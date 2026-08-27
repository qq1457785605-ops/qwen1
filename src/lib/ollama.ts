import type { ChatMessage, ModelInfo, PullEvent, Settings, StreamChunk } from "./types";

/** 探测本地 Ollama 服务,返回延迟与版本 */
export async function testConnection(
  host: string,
  timeoutMs = 2600
): Promise<{ ping: number; version: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(`${host}/api/version`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: { version?: string } = await res.json();
    return { ping: Math.max(1, Math.round(performance.now() - t0)), version: data.version ?? "unknown" };
  } finally {
    clearTimeout(timer);
  }
}

/** 列出已安装模型 GET /api/tags */
export async function listModels(host: string): Promise<ModelInfo[]> {
  const res = await fetch(`${host}/api/tags`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const raw: any[] = data?.models ?? [];
  return raw.map((m) => ({
    name: String(m.name ?? m.model ?? "unknown"),
    size: Number(m.size ?? 0),
    modifiedAt: String(m.modified_at ?? ""),
    params: m.details?.parameter_size,
    quant: m.details?.quantization_level,
    family: m.details?.family,
  }));
}

function friendlyFetchError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("Failed to fetch") || msg.includes("NetworkError") || msg.includes("aborted")) {
    return "无法连接本地服务。请确认 Ollama 已启动(默认 127.0.0.1:11434),且已设置环境变量 OLLAMA_ORIGINS=* 允许浏览器跨域访问。";
  }
  return msg;
}

/** POST /api/chat 流式对话(NDJSON) */
export async function* chatStream(opts: {
  host: string;
  model: string;
  history: ChatMessage[];
  settings: Settings;
  signal: AbortSignal;
}): AsyncGenerator<StreamChunk> {
  let res: Response;
  try {
    res = await fetch(`${opts.host}/api/chat`, {
      method: "POST",
      signal: opts.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: opts.model,
        stream: true,
        system: opts.settings.system || undefined,
        messages: opts.history.map((m) => ({ role: m.role, content: m.content })),
        options: {
          temperature: opts.settings.temperature,
          top_p: opts.settings.topP,
          num_ctx: opts.settings.numCtx,
          seed: opts.settings.seed,
        },
      }),
    });
  } catch (e) {
    throw new Error(friendlyFetchError(e));
  }

  if (!res.ok || !res.body) {
    let detail = `HTTP ${res.status}`;
    try {
      const t = await res.text();
      if (t.includes("not found") || t.includes("model")) detail = `模型 "${opts.model}" 不存在,请先在「模型库」中拉取。`;
      else if (t) detail = t.slice(0, 160);
    } catch {
      /* noop */
    }
    throw new Error(detail);
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      try {
        const j = JSON.parse(line);
        yield {
          delta: j.message?.content ?? "",
          done: !!j.done,
          evalCount: j.eval_count,
          promptEvalCount: j.prompt_eval_count,
          evalDuration: j.eval_duration,
        };
      } catch {
        /* 忽略半行数据 */
      }
    }
  }
  yield { delta: "", done: true };
}

/** POST /api/pull 拉取模型,流式进度 */
export async function* pullModel(
  host: string,
  name: string,
  signal: AbortSignal
): AsyncGenerator<PullEvent> {
  let res: Response;
  try {
    res = await fetch(`${host}/api/pull`, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, stream: true }),
    });
  } catch (e) {
    throw new Error(friendlyFetchError(e));
  }
  if (!res.ok || !res.body) {
    let detail = `HTTP ${res.status}`;
    try {
      const t = await res.text();
      if (t) detail = t.slice(0, 160);
    } catch {
      /* noop */
    }
    throw new Error(detail);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      try {
        const j = JSON.parse(line);
        if (j.error) throw new Error(String(j.error));
        yield {
          status: String(j.status ?? "working"),
          digest: j.digest,
          pct:
            typeof j.total === "number" && j.total > 0 && typeof j.completed === "number"
              ? Math.min(100, Math.round((j.completed / j.total) * 100))
              : undefined,
        };
      } catch (e) {
        if (e instanceof Error && !e.message.includes("JSON")) throw e;
      }
    }
  }
}

/** DELETE /api/delete 删除模型 */
export async function deleteModel(host: string, name: string): Promise<void> {
  const res = await fetch(`${host}/api/delete`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(`删除失败 HTTP ${res.status}`);
}
