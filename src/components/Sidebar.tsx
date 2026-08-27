import type { ConnState, EffMode, EngineMode, LocalEngineState, Session } from "../lib/types";
import { timeAgo } from "../lib/types";
import { IcBook, IcLogo, IcPlus, IcTrash } from "./Icons";

interface Props {
  sessions: Session[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  mode: EngineMode;
  onMode: (m: EngineMode) => void;
  conn: ConnState;
  effMode: EffMode;
  engine: LocalEngineState;
  onOpenHelp: () => void;
}

const MODES: { v: EngineMode; label: string }[] = [
  { v: "local", label: "LOCAL" },
  { v: "api", label: "API" },
  { v: "sim", label: "SIM" },
];

export function Sidebar(p: Props) {
  const localReady = p.engine.status === "ready";
  const localLoading = p.engine.status === "loading";
  const linkColor =
    p.effMode === "local"
      ? localReady
        ? "bg-acc"
        : "bg-amber"
      : p.effMode === "api"
        ? p.conn.status === "online"
          ? "bg-acc"
          : "bg-amber"
        : "bg-amber";

  return (
    <aside className="relative z-10 hidden w-[272px] shrink-0 flex-col border-r border-line bg-bg1/80 backdrop-blur-sm md:flex">
      {/* 品牌区 */}
      <div className="border-b border-line px-5 pb-4 pt-5">
        <div className="flex items-center gap-3">
          <div className="corners flex h-10 w-10 items-center justify-center border border-line bg-panel text-acc">
            <IcLogo className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[17px] font-bold leading-tight tracking-[0.12em] text-txt">
              NEURO<span className="text-acc">DECK</span>
            </div>
            <div className="font-mono text-[9px] tracking-[0.34em] text-faint">
              LOCAL·AI·TERMINAL
            </div>
          </div>
          <span className="ml-auto border border-line px-1.5 py-0.5 font-mono text-[9px] tracking-[0.2em] text-faint">
            v2.4
          </span>
        </div>

        <button
          onClick={p.onNew}
          className="group mt-4 flex w-full cursor-pointer items-center justify-center gap-2 border border-acc/40 bg-acc/8 px-3 py-2.5 font-display text-[12px] font-semibold tracking-[0.24em] text-acc transition-all duration-200 hover:border-acc hover:bg-acc hover:text-bg0 hover:shadow-[0_0_22px_rgba(82,224,140,0.35)]"
        >
          <IcPlus className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-90" />
          新建会话
        </button>
      </div>

      {/* 会话列表 */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="font-mono text-[9.5px] tracking-[0.3em] text-faint">
            SESSIONS//{String(p.sessions.length).padStart(2, "0")}
          </span>
        </div>
        {p.sessions.length === 0 && (
          <div className="mx-2 border border-dashed border-line px-3 py-6 text-center font-mono text-[11px] leading-relaxed text-faint">
            暂无会话
            <br />
            点击上方按钮创建
          </div>
        )}
        <ul className="space-y-1">
          {p.sessions.map((s) => {
            const active = s.id === p.activeId;
            return (
              <li key={s.id}>
                <button
                  onClick={() => p.onSelect(s.id)}
                  className={`group relative w-full cursor-pointer border px-3 py-2.5 text-left transition-all duration-150 ${
                    active
                      ? "border-line2 bg-raise/90 shadow-[inset_2px_0_0_var(--color-acc)]"
                      : "border-transparent hover:border-line hover:bg-panel/70"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 ${
                        active ? "bg-acc shadow-[0_0_6px_rgba(82,224,140,0.8)]" : "bg-faint"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`truncate text-[13px] font-medium ${
                          active ? "text-txt" : "text-dim group-hover:text-txt"
                        }`}
                      >
                        {s.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[9.5px] tracking-wider text-faint">
                        <span>{s.messages.length} MSG</span>
                        <span className="text-line2">|</span>
                        <span>{timeAgo(s.updatedAt)}</span>
                      </div>
                    </div>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        p.onDelete(s.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.stopPropagation();
                          p.onDelete(s.id);
                        }
                      }}
                      className="mt-0.5 cursor-pointer p-1 text-faint opacity-0 transition-all hover:bg-red/15 hover:text-red group-hover:opacity-100"
                      title="删除会话"
                    >
                      <IcTrash className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 底部:引擎模式 */}
      <div className="border-t border-line p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[9.5px] tracking-[0.3em] text-faint">ENGINE//MODE</span>
          <button
            onClick={p.onOpenHelp}
            className="flex cursor-pointer items-center gap-1.5 font-mono text-[9.5px] tracking-[0.2em] text-dim transition-colors hover:text-cyan"
            title="部署指南"
          >
            <IcBook className="h-3.5 w-3.5" />
            部署指南
          </button>
        </div>
        <div className="grid grid-cols-3 border border-line">
          {MODES.map((m) => (
            <button
              key={m.v}
              onClick={() => p.onMode(m.v)}
              className={`cursor-pointer px-2 py-1.5 font-display text-[11px] font-semibold tracking-[0.18em] transition-all duration-150 ${
                p.mode === m.v
                  ? m.v === "sim"
                    ? "bg-amber text-bg0"
                    : "bg-acc text-bg0"
                  : "bg-panel text-faint hover:text-dim"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-2 font-mono text-[10px] text-faint">
          <span
            className={`h-1.5 w-1.5 ${linkColor}`}
            style={{
              animation: `${
                (p.effMode === "local" && localReady) || (p.effMode === "api" && p.conn.status === "online")
                  ? "pulseDot"
                  : "pulseDotAmber"
              } 2s infinite`,
            }}
          />
          <span className={(p.effMode === "local" && localReady) || (p.effMode === "api" && p.conn.status === "online") ? "text-acc" : "text-amber"}>
            {p.effMode === "local"
              ? localReady
                ? "本地直跑"
                : localLoading
                  ? "装载中…"
                  : "待装载"
              : p.effMode === "api"
                ? p.conn.status === "online"
                  ? "API 联机"
                  : "API 离线"
                : "SIM 模拟"}
          </span>
          <span className="ml-auto truncate tracking-tight">
            {p.effMode === "api" && p.conn.status === "online"
              ? `PING ${p.conn.ping}ms`
              : p.effMode === "local" && p.engine.name
                ? p.engine.name
                : "wasm://wllama"}
          </span>
        </div>
      </div>
    </aside>
  );
}
