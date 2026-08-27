export type Role = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  ts: number;
  model?: string;
  engine?: "local" | "api";
  sim?: boolean;
  streaming?: boolean;
  error?: string;
  /** 生成 token 数 */
  tokens?: number;
  promptTokens?: number;
  /** 生成耗时(毫秒) */
  durationMs?: number;
}

export interface Session {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface ModelInfo {
  name: string;
  size: number;
  modifiedAt: string;
  params?: string;
  quant?: string;
  family?: string;
}

export type EngineMode = "local" | "api" | "sim";

export type EffMode = "local" | "api" | "sim";

export interface Settings {
  host: string;
  mode: EngineMode;
  model: string;
  temperature: number;
  topP: number;
  numCtx: number;
  seed: number;
  system: string;
  threads: number;
  useGpu: boolean;
}

/** 浏览器内置推理引擎(wllama / WASM)状态 */
export interface LocalEngineState {
  status: "idle" | "loading" | "ready" | "error";
  name: string;
  size: number;
  /** downloading(在线下载) / parsing(解析 GGUF) / warmup */
  phase: string;
  /** 0-100,本地文件解析阶段为 -1 */
  progress: number;
  backend: string;
  gpuActive: boolean;
  gpuAvailable: boolean;
  threads: number;
  nCtx: number;
  libVersion: string;
  error?: string;
}

export type ConnStatus = "checking" | "online" | "offline";

export interface ConnState {
  status: ConnStatus;
  ping?: number;
  version?: string;
  error?: string;
}

export interface StreamChunk {
  delta: string;
  done: boolean;
  evalCount?: number;
  promptEvalCount?: number;
  /** 纳秒 */
  evalDuration?: number;
}

export interface PullEvent {
  status: string;
  pct?: number;
  digest?: string;
}

export interface ToastMsg {
  id: number;
  text: string;
  kind: "ok" | "warn" | "err";
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatBytes(n: number): string {
  if (!n) return "—";
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = n;
  let i = -1;
  do {
    v /= 1024;
    i++;
  } while (v >= 1024 && i < units.length - 1);
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${units[i]}`;
}

export function timeAgo(ts: number): string {
  const d = Date.now() - ts;
  if (d < 60_000) return "刚刚";
  if (d < 3_600_000) return `${Math.floor(d / 60_000)} 分钟前`;
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)} 小时前`;
  return `${Math.floor(d / 86_400_000)} 天前`;
}

export function formatClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}
