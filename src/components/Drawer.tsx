import { useState } from "react";
import type { ConnState, ModelInfo, Settings } from "../lib/types";
import { formatBytes } from "../lib/types";
import { PULLABLE } from "../lib/mock";
import { IcCheck, IcCube, IcDownload, IcLink, IcRefresh, IcSliders, IcTrash, IcX } from "./Icons";

export type DrawerTab = "models" | "params" | "link";
export interface PullState {
  name: string;
  status: string;
  pct?: number;
}

interface Props {
  tab: DrawerTab | null;
  onTab: (t: DrawerTab) => void;
  onClose: () => void;
  effMode: "live" | "sim";
  models: ModelInfo[];
  selected: string;
  onSelect: (name: string) => void;
  onDeleteModel: (name: string) => void;
  onRefresh: () => void;
  pull: PullState | null;
  onPull: (name: string) => void;
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
  onResetParams: () => void;
  conn: ConnState;
  onHostChange: (h: string) => void;
  onReconnect: () => void;
}

const TABS: { v: DrawerTab; label: string; icon: (p: { className?: string }) => any }[] = [
  { v: "models", label: "模型库", icon: IcCube },
  { v: "params", label: "参数", icon: IcSliders },
  { v: "link", label: "连接", icon: IcLink },
];

const SECTION = "font-mono text-[9.5px] tracking-[0.3em] text-faint";

export function Drawer(p: Props) {
  const [pullName, setPullName] = useState("");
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
                className={`flex cursor-pointer items-center gap-1.5 px-3.5 py-2 font-display text-[11.5px] font-semibold tracking-[0.16em] transition-all ${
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
          {/* ============ 模型库 ============ */}
          {p.tab === "models" && (
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className={SECTION}>已挂载模型//REGISTRY·{p.models.length}</span>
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
                            {m.family && <span className="hidden sm:inline">{m.family}</span>}
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={() => p.onDeleteModel(m.name)}
                              onKeyDown={(e) => e.key === "Enter" && p.onDeleteModel(m.name)}
                              className="ml-auto cursor-pointer p-1 text-faint opacity-0 transition-all hover:bg-red/15 hover:text-red group-hover:opacity-100"
                              title="删除模型"
                            >
                              <IcTrash className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className={SECTION}>拉取新模型//PULL</span>
                  {p.effMode === "sim" && (
                    <span className="border border-amber/40 px-1.5 py-px font-mono text-[9px] tracking-[0.2em] text-amber">
                      SIM 模拟
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={pullName}
                    onChange={(e) => setPullName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && pullName.trim()) {
                        p.onPull(pullName.trim());
                        setPullName("");
                      }
                    }}
                    placeholder="例如 qwen2.5:7b"
                    className="min-w-0 flex-1 border border-line bg-panel px-3 py-2 font-mono text-[12px] text-txt placeholder:text-faint focus:border-acc/60 focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      if (pullName.trim()) {
                        p.onPull(pullName.trim());
                        setPullName("");
                      }
                    }}
                    disabled={!!p.pull}
                    className="cursor-pointer border border-acc/40 bg-acc/8 px-3.5 font-display text-[11px] font-semibold tracking-[0.2em] text-acc transition-all hover:bg-acc hover:text-bg0 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    PULL
                  </button>
                </div>

                {p.pull && (
                  <div className="mt-3 border border-line bg-panel/70 p-3">
                    <div className="flex items-center justify-between font-mono text-[10.5px] tracking-wider">
                      <span className="truncate text-cyan">{p.pull.name}</span>
                      <span className="ml-2 text-acc">{p.pull.pct != null ? `${p.pull.pct}%` : "…"}</span>
                    </div>
                    <div className="mt-2 h-[3px] w-full bg-raise">
                      <div
                        className="stripes h-full transition-[width] duration-200"
                        style={{ width: `${p.pull.pct ?? 4}%` }}
                      />
                    </div>
                    <div className="mt-1.5 truncate font-mono text-[9.5px] text-faint">{p.pull.status}</div>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-1 gap-1.5">
                  {PULLABLE.map((m) => (
                    <div
                      key={m.name}
                      className="group flex items-center gap-2.5 border border-line bg-panel/50 px-3 py-2 transition-colors hover:border-line2 hover:bg-panel"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-mono text-[12px] text-txt">{m.name}</div>
                        <div className="mt-0.5 flex gap-2 font-mono text-[9px] tracking-wider text-faint">
                          <span>{m.size}</span>
                          <span className="text-line2">|</span>
                          <span className="text-dim">{m.tag}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => p.onPull(m.name)}
                        disabled={!!p.pull}
                        className="cursor-pointer border border-line p-1.5 text-dim transition-all hover:border-acc hover:text-acc disabled:cursor-not-allowed disabled:opacity-40"
                        title={`拉取 ${m.name}`}
                      >
                        <IcDownload className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============ 参数 ============ */}
          {p.tab === "params" && (
            <div className="space-y-5">
              <Slider
                label="TEMPERATURE"
                hint="随机性 · 越高越发散"
                min={0}
                max={2}
                step={0.1}
                value={p.settings.temperature}
                display={p.settings.temperature.toFixed(1)}
                onChange={(v) => p.onSettings({ temperature: v })}
              />
              <Slider
                label="TOP_P"
                hint="核采样阈值"
                min={0}
                max={1}
                step={0.05}
                value={p.settings.topP}
                display={p.settings.topP.toFixed(2)}
                onChange={(v) => p.onSettings({ topP: v })}
              />
              <Slider
                label="NUM_CTX"
                hint="上下文窗口"
                min={1024}
                max={32768}
                step={1024}
                value={p.settings.numCtx}
                display={`${(p.settings.numCtx / 1024).toFixed(0)}K`}
                onChange={(v) => p.onSettings({ numCtx: v })}
              />

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-display text-[11px] font-semibold tracking-[0.22em] text-dim">SEED</span>
                  <span className="font-mono text-[10px] text-faint">固定种子可复现输出</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={p.settings.seed}
                    onChange={(e) => p.onSettings({ seed: Number(e.target.value) || 0 })}
                    className="w-full border border-line bg-panel px-3 py-2 font-mono text-[12px] text-txt focus:border-acc/60 focus:outline-none"
                  />
                  <button
                    onClick={() => p.onSettings({ seed: Math.floor(Math.random() * 100000) })}
                    className="cursor-pointer border border-line px-3 font-mono text-[10px] tracking-[0.18em] text-dim transition-colors hover:border-acc hover:text-acc"
                  >
                    RND
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-display text-[11px] font-semibold tracking-[0.22em] text-dim">
                    SYSTEM PROMPT
                  </span>
                  <span className="font-mono text-[10px] text-faint">{p.settings.system.length} 字符</span>
                </div>
                <textarea
                  value={p.settings.system}
                  onChange={(e) => p.onSettings({ system: e.target.value })}
                  rows={5}
                  placeholder="为空则不注入系统提示…"
                  className="w-full resize-none border border-line bg-panel px-3 py-2.5 font-mono text-[12px] leading-relaxed text-txt placeholder:text-faint focus:border-acc/60 focus:outline-none"
                />
              </div>

              <div className="border border-line bg-panel/60 p-3 font-mono text-[10px] leading-relaxed text-faint">
                <span className="text-amber">NOTE//</span> 参数经 Ollama <span className="text-dim">options</span> 字段下发,
                LIVE 模式对真实模型生效;SIM 引擎仅读取 temperature 作为演示。
              </div>

              <button
                onClick={p.onResetParams}
                className="w-full cursor-pointer border border-line bg-panel px-3 py-2.5 font-display text-[11px] font-semibold tracking-[0.24em] text-dim transition-all hover:border-red/60 hover:text-red"
              >
                恢复默认参数
              </button>
            </div>
          )}

          {/* ============ 连接 ============ */}
          {p.tab === "link" && (
            <div className="space-y-5">
              <div>
                <div className="mb-1.5">
                  <span className="font-display text-[11px] font-semibold tracking-[0.22em] text-dim">
                    RUNTIME ENDPOINT
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={p.settings.host}
                    onChange={(e) => p.onHostChange(e.target.value)}
                    className="min-w-0 flex-1 border border-line bg-panel px-3 py-2 font-mono text-[12px] text-txt focus:border-acc/60 focus:outline-none"
                    placeholder="http://127.0.0.1:11434"
                  />
                  <button
                    onClick={p.onReconnect}
                    disabled={p.conn.status === "checking"}
                    className="cursor-pointer border border-acc/40 bg-acc/8 px-3.5 font-display text-[11px] font-semibold tracking-[0.18em] text-acc transition-all hover:bg-acc hover:text-bg0 disabled:opacity-40"
                  >
                    {p.conn.status === "checking" ? "探测中" : "重连"}
                  </button>
                </div>
              </div>

              <div className="corners border border-line bg-panel/60 p-4">
                <div className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.25em] text-faint">
                  LINK//DIAGNOSTICS
                </div>
                <dl className="space-y-2 font-mono text-[11.5px]">
                  <div className="flex justify-between">
                    <dt className="text-faint">状态</dt>
                    <dd className={p.conn.status === "online" ? "text-acc" : p.conn.status === "offline" ? "text-red" : "text-amber"}>
                      {p.conn.status === "online" ? "● ONLINE" : p.conn.status === "offline" ? "● OFFLINE" : "◌ PROBING"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-faint">延迟</dt>
                    <dd className="text-txt">{p.conn.ping != null ? `${p.conn.ping} ms` : "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-faint">OLLAMA 版本</dt>
                    <dd className="text-cyan">{p.conn.version ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-faint">生效引擎</dt>
                    <dd className={p.effMode === "live" ? "text-acc" : "text-amber"}>
                      {p.effMode === "live" ? "LIVE 真实推理" : "SIM 模拟引擎"}
                    </dd>
                  </div>
                </dl>
                {p.conn.error && (
                  <p className="mt-3 border-t border-line pt-2.5 font-mono text-[10px] leading-relaxed text-red/80">
                    {p.conn.error}
                  </p>
                )}
              </div>

              <div className="border border-amber/30 bg-amber/5 p-3.5">
                <div className="mb-1.5 font-display text-[11px] font-semibold tracking-[0.2em] text-amber">
                  浏览器跨域放行(必做)
                </div>
                <p className="mb-2 text-[11.5px] leading-relaxed text-dim">
                  本终端从浏览器直连本地服务,需设置环境变量后重启 Ollama:
                </p>
                <code className="block overflow-x-auto whitespace-nowrap border border-line bg-bg0 px-2.5 py-2 font-mono text-[11px] text-accb">
                  OLLAMA_ORIGINS=* ollama serve
                </code>
              </div>

              <div className="border border-line bg-panel/60 p-3.5 font-mono text-[10px] leading-relaxed text-faint">
                <span className="text-cyan">PROTO//</span> 当前实现 Ollama 原生协议(
                <span className="text-dim">/api/chat · /api/tags · /api/pull</span>)。
                LM Studio(127.0.0.1:1234/v1)与 llama.cpp server 走 OpenAI 兼容协议,可经
                <span className="text-dim"> ollama-bridge </span>类工具转发接入。
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Slider(props: {
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="font-display text-[11px] font-semibold tracking-[0.22em] text-dim">{props.label}</span>
        <span className="font-mono text-[12px] font-medium text-acc">{props.display}</span>
      </div>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      <div className="font-mono text-[9.5px] text-faint">{props.hint}</div>
    </div>
  );
}
