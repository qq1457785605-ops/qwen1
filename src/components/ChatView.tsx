import { useEffect, useRef, useState } from "react";
import type { Session } from "../lib/types";
import { MessageBubble } from "./MessageBubble";
import { IcBolt, IcChevD, IcSend, IcStop } from "./Icons";

interface Props {
  session: Session | null;
  model: string;
  effMode: "live" | "sim";
  host: string;
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onOpenModels: () => void;
}

const QUICK = [
  { t: "本地部署 Ollama 的完整步骤是什么?", tag: "DEPLOY" },
  { t: "GGUF 和量化档位应该怎么选?", tag: "QUANT" },
  { t: "用 Python 写一个流式调用本地模型的示例", tag: "CODE" },
  { t: "我的显存适合跑什么规模的模型?", tag: "VRAM" },
];

export function ChatView(p: Props) {
  const [input, setInput] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const msgs = p.session?.messages ?? [];

  useEffect(() => {
    const el = boxRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [msgs, p.session?.id]);

  const send = () => {
    const t = input.trim();
    if (!t || p.streaming) return;
    p.onSend(t);
    setInput("");
    stickRef.current = true;
  };

  const empty = msgs.length === 0;

  return (
    <div className="relative z-10 flex min-w-0 flex-1 flex-col">
      {/* 消息区 */}
      <div
        ref={boxRef}
        onScroll={() => {
          const el = boxRef.current;
          if (el) stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
        }}
        className="flex-1 overflow-y-auto"
      >
        {empty ? (
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center px-6 py-10 md:px-10">
            <div className="anim-fade-up font-mono text-[10px] tracking-[0.4em] text-faint">
              SESSION//EMPTY — READY TO INFER
            </div>
            <h1
              className="anim-fade-up mt-4 font-display text-[34px] font-bold leading-[1.15] tracking-wide text-txt md:text-[46px]"
              style={{ animationDelay: "60ms" }}
            >
              与本地模型
              <br />
              <span className="text-acc" style={{ textShadow: "0 0 26px rgba(82,224,140,0.35)" }}>
                直接对话。
              </span>
            </h1>
            <p className="anim-fade-up mt-4 max-w-lg text-[13.5px] leading-relaxed text-dim" style={{ animationDelay: "120ms" }}>
              推理发生在你的 GPU / CPU 上——零 API 费用、零数据出域。接入 Ollama
              即为真实模型;未连接时由内置 SIM 引擎应答,随时可试用全部功能。
            </p>

            {/* 系统读数卡 */}
            <div className="anim-fade-up corners mt-7 max-w-md border border-line bg-panel/70 p-4" style={{ animationDelay: "180ms" }}>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-[10.5px] tracking-wider">
                <div className="flex justify-between gap-3">
                  <span className="text-faint">MODE</span>
                  <span className={p.effMode === "live" ? "text-acc" : "text-amber"}>{p.effMode.toUpperCase()}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-faint">MODEL</span>
                  <span className="truncate text-cyan">{p.model}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-faint">HOST</span>
                  <span className="truncate text-dim">{p.host.replace(/^https?:\/\//, "")}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-faint">STATE</span>
                  <span className="text-acc">
                    READY<span className="caret-block ml-1 h-3 w-1.5" />
                  </span>
                </div>
              </div>
            </div>

            {/* 快速提问 */}
            <div className="mt-8">
              <div className="anim-fade-up mb-2.5 font-mono text-[9.5px] tracking-[0.32em] text-faint" style={{ animationDelay: "240ms" }}>
                快速提问//QUICK QUERY
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {QUICK.map((q, i) => (
                  <button
                    key={q.t}
                    onClick={() => p.onSend(q.t)}
                    disabled={p.streaming}
                    className="anim-fade-up group cursor-pointer border border-line bg-panel/60 px-4 py-3 text-left transition-all duration-200 hover:border-acc/60 hover:bg-acc/6 hover:shadow-[0_0_24px_rgba(82,224,140,0.12)] disabled:cursor-not-allowed disabled:opacity-50"
                    style={{ animationDelay: `${280 + i * 70}ms` }}
                  >
                    <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.28em] text-faint">
                      <span>
                        {String(i + 1).padStart(2, "0")}
                        <span className="text-line2">//</span>
                        <span className="text-amber/80">{q.tag}</span>
                      </span>
                      <IcBolt className="h-3 w-3 text-faint transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-acc" />
                    </div>
                    <div className="mt-1.5 text-[13px] leading-snug text-dim transition-colors group-hover:text-txt">
                      {q.t}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="anim-fade-up mt-8 font-mono text-[9.5px] tracking-[0.22em] text-faint" style={{ animationDelay: "560ms" }}>
              ENTER 发送 · SHIFT+ENTER 换行 · CTRL/⌘+K 模型库
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-3xl space-y-6 px-5 py-7 md:px-8">
            {msgs.map((m) => (
              <MessageBubble key={m.id} msg={m} />
            ))}
            <div className="h-2" />
          </div>
        )}
      </div>

      {/* 输入坞 */}
      <div className="shrink-0 border-t border-line bg-bg1/85 backdrop-blur-sm">
        <div className="mx-auto w-full max-w-3xl px-5 pb-4 pt-2.5 md:px-8">
          <div className="mb-1.5 flex items-center gap-2 font-mono text-[9.5px] tracking-[0.2em]">
            <button
              onClick={p.onOpenModels}
              className="flex cursor-pointer items-center gap-1 border border-line bg-panel px-2 py-1 text-cyan transition-colors hover:border-cyan/60"
              title="切换模型"
            >
              {p.model}
              <IcChevD className="h-2.5 w-2.5" />
            </button>
            <span
              className={`border px-2 py-1 ${
                p.effMode === "live" ? "border-acc/40 text-acc" : "border-amber/40 text-amber"
              }`}
            >
              {p.effMode === "live" ? "LIVE" : "SIM"}
            </span>
            <span className="ml-auto text-faint">{input.length > 0 ? `${input.length} 字符` : ""}</span>
          </div>

          <div
            className={`corners flex items-end gap-2 border bg-panel/80 p-2 transition-colors duration-200 ${
              p.streaming ? "border-acc/50 shadow-[0_0_28px_rgba(82,224,140,0.1)]" : "border-line focus-within:border-acc/50"
            }`}
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder={p.streaming ? "模型正在生成…" : "输入问题,与本地模型对话…"}
              className="max-h-40 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[13.5px] leading-relaxed text-txt placeholder:text-faint focus:outline-none"
            />
            {p.streaming ? (
              <button
                onClick={p.onStop}
                className="flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center border border-red/50 bg-red/10 text-red transition-all hover:bg-red hover:text-bg0 hover:shadow-[0_0_20px_rgba(255,107,107,0.4)]"
                title="停止生成"
              >
                <IcStop className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={send}
                disabled={!input.trim()}
                className="flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center border border-acc/50 bg-acc/10 text-acc transition-all duration-150 hover:bg-acc hover:text-bg0 hover:shadow-[0_0_22px_rgba(82,224,140,0.45)] disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-faint"
                title="发送 (Enter)"
              >
                <IcSend className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
