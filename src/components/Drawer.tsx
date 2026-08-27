import { useState, type DragEvent } from "react";
import type { ConnState, LocalEngineState, ModelInfo, Settings } from "../lib/types";
import { formatBytes } from "../lib/types";
import { PULLABLE } from "../lib/mock";
import { gpuAvailable, maxThreads, PRESETS } from "../lib/localEngine";
import {
  IcBolt,
  IcCheck,
  IcChip,
  IcCube,
  IcDownload,
  IcLayers,
  IcLink,
  IcPower,
  IcRefresh,
  IcSliders,
  IcStop,
  IcTrash,
  IcX,
} from "./Icons";

export type DrawerTab = "local" | "models" | "params" | "link";
export interface PullState {
  name: string;
  status: string;
  pct?: number;
}

interface Props {
  tab: DrawerTab | null;
  onTab: (t: DrawerTab) => void;
  onClose: () => void;
  effMode: "local" | "api" | "sim";
  /* 本地引擎 */
  engine: LocalEngineState;
  onPickFile: () => void;
  onLoadFiles: (files: File[]) => void;
  onLoadUrl: (url: string) => void;
  onUnload: () => void;
  onCancelLoad: () => void;
  /* API 模式 */
  models: ModelInfo[];
  selected: string;
  onSelect: (name: string) => void;
  onDeleteModel: (name: string) => void;
  onRefresh: () => void;
  pull: PullState | null;
  onPull: (name: string) => void;
  /* 通用 */
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
  onResetParams: () => void;
  conn: ConnState;
  onHostChange: (h: string) => void;
  onReconnect: () => void;
}

const TABS: { v: DrawerTab; label: string; icon: (p: { className?: string }) => any }[] = [
  { v: "local", label: "模型舱", icon: IcChip },
  { v: "models", label: "API库", icon: IcCube },
  { v: "params", label: "参数", icon: IcSliders },
  { v: "link", label: "连接", icon: IcLink },
];

const SECTION = "font-mono text-[9.5px] tracking-[0.3em] text-faint";
const hint = "font-mono text-[10px] leading-relaxed text-faint";

export function DropZone({
  onFiles,
  compact,
}: {
  onFiles: (files: File[]) => void;
  compact?: boolean;
}) {
  const [over, setOver] = useState(false);
  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => /\.gguf$/i.test(f.name));
    if (files.length) onFiles(files);
  };
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      onClick={() => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".gguf";
        input.multiple = true;
        input.onchange = () => {
          if (input.files?.length) onFiles(Array.from(input.files));
        };
        input.click();
      }}
      className={`group cursor-pointer border border-dashed text-center transition-all duration-200 ${
        over
          ? "border-acc bg-acc/10 shadow-[0_0_30px_rgba(82,224,140,0.25)]"
          : "border-line2 bg-panel/40 hover:border-acc/60 hover:bg-acc/4"
      } ${compact ? "px-4 py-5" : "px-4 py-7"}`}
      title="点击选择或拖入 .gguf 文件(支持分片多选)"
    >
      <IcDownload
        className={`mx-auto transition-transform duration-200 ${over ? "h-8 w-8 text-acc" : "h-6 w-6 text-faint group-hover:text-acc group-hover:translate-y-0.5"} ${compact ? "h-5 w-5" : ""}`}
      />
      <div className={`mt-2 font-display font-semibold tracking-[0.14em] ${over ? "text-acc" : "text-dim"}`}>
        {over ? "松开以装载" : "拖入 GGUF 模型文件"}
      </div>
      <div className="mt-1 font-mono text-[9.5px] tracking-[0.2em] text-faint">
        点击选择 · 支持分片多选 · 文件不出本机
      </div>
    </div>
  );
}

function EngineStatusCard(p: Props) {
  const e = p.engine;
  const loading = e.status === "loading";
  const dot =
    e.status === "ready" ? "bg-acc" : loading ? "bg-amber" : e.status === "error" ? "bg-red" : "bg-faint";
  return (
    <div className={`corners border p-3.5 ${e.status === "error" ? "border-red/40" : "border-line"} bg-panel/60`}>
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 ${dot}`} style={loading ? { animation: "pulseDotAmber 1.2s infinite" } : undefined} />
        <span className="font-display text-[12px] font-bold tracking-[0.2em] text-txt">
          {e.status === "ready" ? "ENGINE//READY" : loading ? "ENGINE//LOADING" : e.status === "error" ? "ENGINE//FAULT" : "ENGINE//IDLE"}
        </span>
        {e.status === "ready" && (
          <button
            onClick={p.onUnload}
            className="ml-auto flex cursor-pointer items-center gap-1 border border-line px-2 py-1 font-mono text-[9.5px] tracking-[0.18em] text-dim transition-all hover:border-red/60 hover:text-red"
          >
            <IcPower className="h-3 w-3" /> 卸载
          </button>
        )}
        {loading && (
          <button
            onClick={p.onCancelLoad}
            className="ml-auto flex cursor-pointer items-center gap-1 border border-line px-2 py-1 font-mono text-[9.5px] tracking-[0.18em] text-dim transition-all hover:border-red/60 hover:text-red"
          >
            <IcStop className="h-3 w-3" /> 中止
          </button>
        )}
      </div>

      {e.name && (
        <div className="mt-2 truncate font-mono text-[11.5px] text-cyan" title={e.name}>
          {e.name}
        </div>
      )}

      {loading && (
        <div className="mt-2.5">
          <div className="mb-1 flex justify-between font-mono text-[9.5px] tracking-[0.2em] text-dim">
            <span>
              {e.phase === "downloading" ? "正在下载(完成后自动缓存)" : e.phase === "gpu-offload" ? "WEBGPU 层卸载" : "解析 GGUF / 构建 KV"}
            </span>
            <span className="text-acc">{e.progress >= 0 ? `${e.progress}%` : "…"}</span>
          </div>
          <div className="h-[5px] w-full bg-raise">
            {e.progress >= 0 ? (
              <div className="stripes h-full transition-[width] duration-150" style={{ width: `${e.progress}%` }} />
            ) : (
              <div className="h-full w-full animate-pulse bg-amber/50" />
            )}
          </div>
        </div>
      )}

      {e.status === "error" && <div className="mt-2 font-mono text-[10.5px] leading-relaxed text-red/90">{e.error}</div>}

      {e.status === "ready" && (
        <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[10px] tracking-wider text-faint">
          <span>
            后端 <span className="text-acc">{e.gpuActive ? "WEBGPU+WASM" : e.backend}</span>
          </span>
          <span>
            线程 <span className="text-acc">{e.threads}T</span>
          </span>
          <span>
            上下文 <span className="text-acc">{e.nCtx}</span>
          </span>
          <span>
            体积 <span className="text-acc">{formatBytes(e.size)}</span>
          </span>
          <span className="col-span-2 truncate">
            libllama <span className="text-dim">{e.libVersion}</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function Drawer(p: Props) {
  const [pullName, setPullName] = useState("");
  const [url, setUrl] = useState("");
  if (!p.tab) return null;

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-bg0/70 backdrop-blur-[2px]" onClick={p.onClose} />
      <div className="anim-slide-r absolute right-0 top-0 flex h-full w-[400px] max-w-[92vw] flex-col border-l border-line bg-bg1 shadow-[-24px_0_60px_rgba(0,0,0,0.45)]">
        {/* 头部 */}
        <div className="flex items-center border-b border-line px-4 py-3">
          <div className="flex border border-line">
            {TABS.map((t) => (
              <button
                key={t.v}
                onClick={() => p.onTab(t.v)}
                className={`flex cursor-pointer items-center gap-1.5 px-3 py-2 font-display text-[11px] font-semibold tracking-[0.14em] transition-all ${
                  p.tab === t.v ? "bg-acc text-bg0" : "bg-panel text-faint hover:text-dim"
                }`}
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            ))}
          </div>
          <button
            onClick={p.onClose}
            className="ml-auto cursor-pointer p-1.5 text-faint transition-colors hover:bg-panel hover:text-red"
            title="关闭 (Esc)"
          >
            <IcX className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {/* ============ 模型舱:浏览器直跑 GGUF ============ */}
          {p.tab === "local" && (
            <div className="space-y-5">
              <EngineStatusCard {...p} />

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className={SECTION}>装载//LOAD·GGUF</span>
                  <span className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.18em] text-faint">
                    <IcBolt className="h-3 w-3 text-amber" />
                    {gpuAvailable() ? "WEBGPU 可用" : "纯 CPU 模式"}
                  </span>
                </div>
                <DropZone onFiles={p.onLoadFiles} />
                <div className="mt-2 flex gap-1.5">
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && url.trim()) {
                        p.onLoadUrl(url.trim());
                        setUrl("");
                      }
                    }}
                    placeholder="或粘贴 GGUF 直链(HuggingFace / 任意 URL)…"
                    className="min-w-0 flex-1 border border-line bg-panel px-2.5 py-2 font-mono text-[11px] text-txt placeholder:text-faint focus:border-acc/60 focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      if (url.trim()) {
                        p.onLoadUrl(url.trim());
                        setUrl("");
                      }
                    }}
                    disabled={!url.trim()}
                    className="cursor-pointer border border-line bg-panel px-3 font-mono text-[10px] tracking-[0.18em] text-dim transition-all enabled:hover:border-acc/60 enabled:hover:text-acc disabled:opacity-40"
                  >
                    拉载
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2">
                  <span className={SECTION}>预设模型//PRESETS·HF·HUB</span>
                </div>
                <ul className="space-y-1.5">
                  {PRESETS.map((m) => (
                    <li key={m.file} className="border border-line bg-panel/60 px-3 py-2.5 transition-colors hover:border-line2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-medium text-cyan">{m.name}</span>
                        <span className="border border-line px-1 py-px font-mono text-[8.5px] tracking-[0.15em] text-faint">{m.tag}</span>
                        <span className="ml-auto font-mono text-[10px] text-faint">{m.size}</span>
                      </div>
                      <div className="mt-1 font-mono text-[9.5px] leading-relaxed text-faint">{m.note}</div>
                      <button
                        onClick={() => p.onLoadUrl(m.url)}
                        disabled={p.engine.status === "loading"}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 border border-acc/35 bg-acc/5 py-1.5 font-display text-[10.5px] font-semibold tracking-[0.22em] text-acc transition-all duration-150 enabled:hover:bg-acc enabled:hover:text-bg0 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <IcDownload className="h-3 w-3" />
                        {p.engine.status === "loading" && p.engine.name.endsWith(m.file) ? "装载中…" : "下载并装载"}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className={hint}>
                  在线拉载会写入浏览器缓存(OPFS),同一模型再次装载可离线秒开。
                </p>
              </div>

              <div>
                <div className="mb-2.5">
                  <span className={SECTION}>运行时//RUNTIME·下次装载生效</span>
                </div>
                <label className="mb-1 flex items-center justify-between font-mono text-[10.5px] tracking-[0.18em] text-dim">
                  <span>推理线程</span>
                  <span className="text-acc">{p.settings.threads}T</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={maxThreads()}
                  value={p.settings.threads}
                  onChange={(e) => p.onSettings({ threads: Number(e.target.value) })}
                />
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-mono text-[10.5px] tracking-[0.18em] text-dim">WebGPU 卸载</span>
                  <button
                    onClick={() => p.onSettings({ useGpu: !p.settings.useGpu })}
                    className={`relative h-5 w-10 cursor-pointer border transition-colors ${
                      p.settings.useGpu ? "border-acc bg-acc/20" : "border-line2 bg-panel"
                    }`}
                    role="switch"
                    aria-checked={p.settings.useGpu}
                  >
                    <span
                      className={`absolute top-0.5 h-3.5 w-3.5 transition-all ${
                        p.settings.useGpu ? "left-[22px] bg-acc" : "left-0.5 bg-faint"
                      }`}
                    />
                  </button>
                </div>
                <p className={`${hint} mt-1.5`}>
                  {gpuAvailable()
                    ? "开启后模型层将卸载到 GPU,失败时自动回退 CPU。"
                    : "当前浏览器未暴露 WebGPU,将使用纯 CPU(WASM)推理。"}
                </p>
              </div>
            </div>
          )}

          {/* ============ API 模型库 ============ */}
          {p.tab === "models" && (
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className={SECTION}>API·已挂载//REGISTRY·{p.models.length}</span>
                  <button
                    onClick={p.onRefresh}
                    className="flex cursor-pointer items-center gap-1 font-mono text-[10px] tracking-[0.18em] text-dim transition-colors hover:text-acc"
                  >
                    <IcRefresh className="h-3 w-3" /> 刷新
                  </button>
                </div>
                {p.models.length === 0 ? (
                  <div className="border border-dashed border-line px-3 py-6 text-center font-mono text-[11px] leading-relaxed text-faint">
                    注册表为空
                    <br />
                    请在下方拉取一个模型
                  </div>
                ) : (
                  <ul className="space-y-1.5">
                    {p.models.map((m) => {
                      const active = m.name === p.selected;
                      return (
                        <li
                          key={m.name}
                          className={`group border px-3 py-2.5 transition-all duration-150 ${
                            active
                              ? "border-acc/50 bg-acc/6 shadow-[inset_2px_0_0_var(--color-acc)]"
                              : "border-line bg-panel/60 hover:border-line2"
                          }`}
                        >
                          <button
                            onClick={() => p.onSelect(m.name)}
                            className="flex w-full cursor-pointer items-center gap-2 text-left"
                          >
                            <span className={`font-mono text-[12.5px] font-medium ${active ? "text-accb" : "text-cyan"}`}>
                              {m.name}
                            </span>
                            {active && <IcCheck className="ml-auto h-3.5 w-3.5 shrink-0 text-acc" />}
                          </button>
                          <div className="mt-1 flex items-center gap-2 font-mono text-[9.5px] tracking-wider text-faint">
                            {m.params && <span className="border border-line px-1 py-px">{m.params}</span>}
                            {m.quant && <span className="border border-line px-1 py-px">{m.quant}</span>}
                            <span>{formatBytes(m.size)}</span>
                            <button
                              onClick={() => p.onDeleteModel(m.name)}
                              className="ml-auto cursor-pointer p-0.5 text-faint opacity-0 transition-all hover:text-red group-hover:opacity-100"
                              title="从本地服务删除该模型"
                            >
                              <IcTrash className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <div className="mb-2">
                  <span className={SECTION}>拉取模型//PULL</span>
                </div>
                {p.pull && (
                  <div className="mb-3 border border-amber/40 bg-amber/5 p-3">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px] tracking-wider">
                      <span className="truncate text-amber">{p.pull.name}</span>
                      <span className="text-dim">{p.pull.pct != null ? `${p.pull.pct}%` : "…"}</span>
                    </div>
                    <div className="h-[5px] w-full bg-raise">
                      {p.pull.pct != null ? (
                        <div className="stripes h-full" style={{ width: `${p.pull.pct}%` }} />
                      ) : (
                        <div className="h-full w-full animate-pulse bg-amber/50" />
                      )}
                    </div>
                    <div className="mt-1.5 truncate font-mono text-[9px] tracking-wider text-faint">{p.pull.status}</div>
                  </div>
                )}
                <div className="flex gap-1.5">
                  <input
                    value={pullName}
                    onChange={(e) => setPullName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && pullName.trim()) {
                        p.onPull(pullName.trim());
                        setPullName("");
                      }
                    }}
                    placeholder="模型名,如 mistral-nemo:12b"
                    className="min-w-0 flex-1 border border-line bg-panel px-2.5 py-2 font-mono text-[11px] text-txt placeholder:text-faint focus:border-acc/60 focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      if (pullName.trim()) {
                        p.onPull(pullName.trim());
                        setPullName("");
                      }
                    }}
                    disabled={!pullName.trim() || !!p.pull}
                    className="cursor-pointer border border-line bg-panel px-3 font-mono text-[10px] tracking-[0.18em] text-dim transition-all enabled:hover:border-acc/60 enabled:hover:text-acc disabled:opacity-40"
                  >
                    PULL
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2">
                  <span className={SECTION}>推荐目录//CATALOG</span>
                </div>
                <ul className="space-y-1.5">
                  {PULLABLE.map((m) => (
                    <li
                      key={m.name}
                      className="flex items-center gap-2 border border-line bg-panel/60 px-3 py-2 transition-colors hover:border-line2"
                    >
                      <span className="font-mono text-[12px] text-cyan">{m.name}</span>
                      <span className="border border-line px-1 py-px font-mono text-[8.5px] tracking-[0.15em] text-faint">{m.tag}</span>
                      <span className="ml-auto font-mono text-[10px] text-faint">{m.size}</span>
                      <button
                        onClick={() => p.onPull(m.name)}
                        disabled={!!p.pull}
                        className="cursor-pointer p-1 text-faint transition-colors enabled:hover:text-acc disabled:opacity-40"
                        title={`拉取 ${m.name}`}
                      >
                        <IcDownload className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className={`${hint} mt-2`}>此目录通过 Ollama /api/pull 下发,仅在 API 模式联机时可用。</p>
              </div>
            </div>
          )}

          {/* ============ 参数 ============ */}
          {p.tab === "params" && (
            <div className="space-y-5">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className={SECTION}>采样//SAMPLING</span>
                  <button
                    onClick={p.onResetParams}
                    className="flex cursor-pointer items-center gap-1 font-mono text-[10px] tracking-[0.18em] text-dim transition-colors hover:text-amber"
                  >
                    <IcRefresh className="h-3 w-3" /> 重置
                  </button>
                </div>

                <label className="mb-1 flex items-center justify-between font-mono text-[10.5px] tracking-[0.18em] text-dim">
                  <span>TEMPERATURE</span>
                  <span className="text-acc">{p.settings.temperature.toFixed(2)}</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={p.settings.temperature}
                  onChange={(e) => p.onSettings({ temperature: Number(e.target.value) })}
                />
                <p className={hint}>0 = 确定性输出,越高越发散。对话推荐 0.6~0.9。</p>

                <label className="mb-1 mt-4 flex items-center justify-between font-mono text-[10.5px] tracking-[0.18em] text-dim">
                  <span>TOP_P</span>
                  <span className="text-acc">{p.settings.topP.toFixed(2)}</span>
                </label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={p.settings.topP}
                  onChange={(e) => p.onSettings({ topP: Number(e.target.value) })}
                />

                <label className="mb-1 mt-4 flex items-center justify-between font-mono text-[10.5px] tracking-[0.18em] text-dim">
                  <span>SEED</span>
                  <span className="text-acc">{p.settings.seed}</span>
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    value={p.settings.seed}
                    onChange={(e) => p.onSettings({ seed: Number(e.target.value) || 0 })}
                    className="min-w-0 flex-1 border border-line bg-panel px-2.5 py-2 font-mono text-[11px] text-txt focus:border-acc/60 focus:outline-none"
                  />
                  <button
                    onClick={() => p.onSettings({ seed: Math.floor(Math.random() * 100000) })}
                    className="cursor-pointer border border-line bg-panel px-3 font-mono text-[10px] tracking-[0.18em] text-dim transition-all hover:border-acc/60 hover:text-acc"
                  >
                    随机
                  </button>
                </div>
              </div>

              <div>
                <span className={SECTION}>上下文//CONTEXT</span>
                <div className="mt-2 grid grid-cols-4 border border-line">
                  {[2048, 4096, 8192, 16384].map((v) => (
                    <button
                      key={v}
                      onClick={() => p.onSettings({ numCtx: v })}
                      className={`cursor-pointer py-2 font-mono text-[10.5px] transition-all ${
                        p.settings.numCtx === v ? "bg-acc text-bg0" : "bg-panel text-faint hover:text-dim"
                      }`}
                    >
                      {v >= 1024 ? `${v / 1024}K` : v}
                    </button>
                  ))}
                </div>
                <p className={`${hint} mt-1.5`}>
                  <IcLayers className="mr-1 inline h-3 w-3" />
                  本地引擎:下次装载模型生效;API 模式随每次请求下发。
                </p>
              </div>

              <div>
                <span className={SECTION}>系统提示//SYSTEM</span>
                <textarea
                  value={p.settings.system}
                  onChange={(e) => p.onSettings({ system: e.target.value })}
                  rows={5}
                  placeholder="可选。留空则使用模型内置行为…"
                  className="mt-2 w-full resize-y border border-line bg-panel px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-txt placeholder:text-faint focus:border-acc/60 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* ============ 连接 ============ */}
          {p.tab === "link" && (
            <div className="space-y-5">
              <div>
                <span className={SECTION}>API·端点//ENDPOINT</span>
                <div className="mt-2 flex gap-1.5">
                  <input
                    value={p.settings.host}
                    onChange={(e) => p.onHostChange(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && p.onReconnect()}
                    className="min-w-0 flex-1 border border-line bg-panel px-2.5 py-2 font-mono text-[11px] text-txt focus:border-acc/60 focus:outline-none"
                    placeholder="http://127.0.0.1:11434"
                  />
                  <button
                    onClick={p.onReconnect}
                    disabled={p.conn.status === "checking"}
                    className="cursor-pointer border border-line bg-panel px-3 font-mono text-[10px] tracking-[0.18em] text-dim transition-all enabled:hover:border-acc/60 enabled:hover:text-acc disabled:opacity-40"
                  >
                    连接
                  </button>
                </div>
                <p className={`${hint} mt-1.5`}>兼容 Ollama(11434)/ llama.cpp server / LM Studio(1234,v1 前缀)。</p>
              </div>

              <div className={`border p-3.5 ${p.conn.status === "online" ? "border-acc/40" : p.conn.status === "checking" ? "border-amber/40" : "border-line"} bg-panel/60`}>
                <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.2em]">
                  <span
                    className={`h-2 w-2 ${
                      p.conn.status === "online" ? "bg-acc" : p.conn.status === "checking" ? "bg-amber" : "bg-red"
                    }`}
                  />
                  <span className={p.conn.status === "online" ? "text-acc" : p.conn.status === "checking" ? "text-amber" : "text-red"}>
                    {p.conn.status === "online" ? "ONLINE" : p.conn.status === "checking" ? "PROBING…" : "OFFLINE"}
                  </span>
                  {p.conn.ping != null && <span className="ml-auto text-faint">{p.conn.ping}ms</span>}
                </div>
                {p.conn.version && (
                  <div className="mt-1.5 font-mono text-[10px] text-dim">OLLAMA v{p.conn.version}</div>
                )}
                {p.conn.status === "offline" && (
                  <div className="mt-2 font-mono text-[10px] leading-relaxed text-faint">
                    无法连接本地服务。本地引擎(模型舱)不需要此服务;
                    如需 API 模式,请先启动 Ollama 并放行 OLLAMA_ORIGINS。
                  </div>
                )}
              </div>

              <div className="border border-line bg-panel/50 p-3.5">
                <div className="mb-2 font-mono text-[9.5px] tracking-[0.3em] text-acc">快速排障//TROUBLESHOOT</div>
                <ol className="list-decimal space-y-1.5 pl-4 font-mono text-[10px] leading-relaxed text-dim marker:text-acc">
                  <li>确认 ollama serve 正在运行(状态栏托盘图标)</li>
                  <li>设置 OLLAMA_ORIGINS=* 后重启服务,否则浏览器跨域被拒</li>
                  <li>端口被占用时可改用自定义端点</li>
                  <li>仍失败?切回 LOCAL 模式直跑 GGUF,零依赖</li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
