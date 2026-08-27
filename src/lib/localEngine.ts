import type { Wllama as WllamaType } from "@wllama/wllama/esm/index.js";
import type { Settings, StreamChunk } from "./types";

/**
 * 浏览器内直跑 GGUF —— 基于 wllama(llama.cpp 的 WASM/WebGPU 移植)
 * 不依赖 Ollama / LM Studio 等任何外部服务。
 *
 * 注意:wllama 本体与 wasm 均通过动态 import 惰性加载,
 * 即使运行环境不支持,主界面也绝不会因此无法渲染。
 */

export type LocalSource =
  | { kind: "file"; blobs: Blob[]; name: string; size: number }
  | { kind: "url"; url: string; name: string; size: number };

export interface LoadResult {
  backend: string;
  threads: number;
  gpuActive: boolean;
  nCtx: number;
  libVersion: string;
}

export const PRESETS = [
  {
    name: "TinyLlama Stories 260K",
    file: "stories260K.gguf",
    url: "https://huggingface.co/ggml-org/models/resolve/main/tinyllamas/stories260K.gguf",
    size: "1.6 MB",
    sizeBytes: 1_600_000,
    tag: "秒测",
    note: "260K 参数玩具模型,数秒加载,用于验证推理链路",
  },
  {
    name: "SmolLM2 135M Instruct",
    file: "SmolLM2-135M-Instruct-Q8_0.gguf",
    url: "https://huggingface.co/ggml-org/models/resolve/main/SmolLM2-135M-Instruct-Q8_0.gguf",
    size: "≈145 MB",
    sizeBytes: 145_000_000,
    tag: "EN·CHAT",
    note: "HuggingFace 出品,Q8 量化,英文问答响应飞快",
  },
  {
    name: "Qwen2.5 0.5B Instruct",
    file: "Qwen2.5-0.5B-Instruct-Q4_K_M.gguf",
    url: "https://huggingface.co/bartowski/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/Qwen2.5-0.5B-Instruct-Q4_K_M.gguf",
    size: "≈440 MB",
    sizeBytes: 440_000_000,
    tag: "中文",
    note: "通义千问最小杯,Q4_K_M 量化,中文对话可用",
  },
];

let wllama: WllamaType | null = null;
let loaded = false;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let AbortErrCtor: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let LibVersion: (() => string) | null = null;

/** 惰性初始化 wllama 实例(首次装载模型时才加载引擎与 wasm) */
async function ensure(): Promise<WllamaType> {
  if (wllama) return wllama;
  try {
    const [mod, wasmMod] = await Promise.all([
      import("@wllama/wllama/esm/index.js"),
      import("@wllama/wllama/esm/wasm/wllama.wasm?url"),
    ]);
    AbortErrCtor = mod.WllamaAbortError;
    LibVersion = () => mod.Wllama.getLibllamaVersion();
    wllama = new mod.Wllama(
      { default: wasmMod.default },
      { suppressNativeLog: true, logger: mod.LoggerWithoutDebug }
    );
    return wllama;
  } catch (e) {
    throw new Error(
      `推理引擎初始化失败:${e instanceof Error ? e.message : String(e)}(请确认浏览器支持 WebAssembly)`
    );
  }
}

export function gpuAvailable(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator;
}

export function isAbortError(e: unknown): boolean {
  return (
    (AbortErrCtor != null && e instanceof AbortErrCtor) ||
    (e instanceof DOMException && e.name === "AbortError") ||
    (e instanceof Error && e.name === "AbortError") ||
    (typeof e === "object" && e !== null && "name" in e && (e as { name?: string }).name === "AbortError")
  );
}

export function maxThreads(): number {
  return Math.max(1, (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4);
}

/**
 * 加载 GGUF:本地文件(Blob[])或 URL(自动下载并写入浏览器缓存,离线可复用)
 */
export async function loadLocalModel(
  src: LocalSource,
  opts: { threads: number; useGpu: boolean; nCtx: number; seed: number; signal: AbortSignal },
  onPhase: (phase: string, progress: number) => void
): Promise<LoadResult> {
  const w = await ensure();
  if (loaded) {
    await w.exit();
    loaded = false;
  }

  const baseParams = {
    n_threads: opts.threads,
    n_ctx: opts.nCtx,
    seed: opts.seed,
    flash_attn: false,
  };

  const tryLoad = async (gpuLayers: number) => {
    if (src.kind === "file") {
      onPhase("parsing", -1);
      await w.loadModel(src.blobs, { ...baseParams, n_gpu_layers: gpuLayers });
    } else {
      onPhase("downloading", 0);
      await w.loadModelFromUrl(src.url, {
        ...baseParams,
        n_gpu_layers: gpuLayers,
        useCache: true,
        signal: opts.signal,
        progressCallback: ({ loaded: ld, total }: { loaded: number; total: number }) => {
          if (total > 0) onPhase("downloading", Math.min(99, Math.round((ld / total) * 100)));
        },
      });
    }
  };

  let gpuActive = false;
  const wantGpu = opts.useGpu && gpuAvailable();
  if (wantGpu) {
    try {
      onPhase("gpu-offload", src.kind === "file" ? -1 : 0);
      await tryLoad(99);
      gpuActive = true;
    } catch (e) {
      if (isAbortError(e)) throw e;
      // WebGPU 卸载失败时自动回退 CPU
      await w.exit().catch(() => undefined);
      gpuActive = false;
      await tryLoad(0);
    }
  } else {
    await tryLoad(0);
  }

  loaded = true;
  const info = w.getLoadedContextInfo();
  return {
    backend: w.isMultithread() ? "WASM-MT" : "WASM-ST",
    threads: w.getNumThreads(),
    gpuActive,
    nCtx: info.n_ctx,
    libVersion: LibVersion ? LibVersion() : "",
  };
}

export async function unloadLocalModel(): Promise<void> {
  if (wllama) {
    await wllama.exit();
    // 释放 worker,重建实例以备下次加载
    wllama = null;
    loaded = false;
  }
}

export function isLocalLoaded(): boolean {
  return loaded && wllama !== null && wllama.isModelLoaded();
}

/**
 * 流式对话(OAI 兼容协议 + jinja chat template,由模型 GGUF 自带)
 */
export async function* localChatStream(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  s: Settings,
  signal: AbortSignal
): AsyncGenerator<StreamChunk> {
  if (!loaded || !wllama) throw new Error("模型未加载 — 请先在「模型舱」载入 GGUF 文件");
  const w = wllama;

  const buf: StreamChunk[] = [];
  let resolve: (() => void) | null = null;
  let finished = false;
  let failure: unknown = null;
  let usage: { completion_tokens?: number; prompt_tokens?: number } = {};
  let perSecond = 0;

  const push = (c: StreamChunk) => {
    buf.push(c);
    if (resolve) {
      const r = resolve;
      resolve = null;
      r();
    }
  };

  w.createChatCompletion({
    messages,
    stream: true,
    abortSignal: signal,
    temperature: s.temperature,
    top_p: s.topP,
    top_k: 40,
    seed: s.seed,
    max_tokens: 2048,
    onData: (chunk) => {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) push({ delta, done: false });
      if (chunk.usage) usage = chunk.usage;
      if (chunk.timings?.predicted_per_second) perSecond = chunk.timings.predicted_per_second;
    },
  })
    .then(() => {
      finished = true;
      push({
        delta: "",
        done: true,
        evalCount: usage.completion_tokens,
        promptEvalCount: usage.prompt_tokens,
        evalDuration:
          perSecond > 0 && usage.completion_tokens
            ? Math.round((usage.completion_tokens / perSecond) * 1e9)
            : undefined,
      });
    })
    .catch((e) => {
      finished = true;
      failure = e;
      push({ delta: "", done: true });
    });

  while (true) {
    while (buf.length > 0) yield buf.shift()!;
    if (finished) {
      if (failure) throw failure;
      return;
    }
    await new Promise<void>((r) => {
      resolve = r;
    });
  }
}
