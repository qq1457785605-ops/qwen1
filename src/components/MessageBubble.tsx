import { useState } from "react";
import type { ChatMessage } from "../lib/types";
import { Markdown } from "../lib/markdown";
import { IcCopy, IcTerminal, IcUser } from "./Icons";

export function MessageBubble({ msg }: { msg: ChatMessage }) {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === "user";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg.content);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = msg.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (isUser) {
    return (
      <div className="anim-fade-up flex justify-end">
        <div className="max-w-[86%] md:max-w-[72%]">
          <div className="mb-1 flex items-center justify-end gap-2 font-mono text-[9.5px] tracking-[0.25em] text-amber/80">
            <span>{new Date(msg.ts).toLocaleTimeString("zh-CN", { hour12: false })}</span>
            <span className="flex items-center gap-1">
              OPERATOR <IcUser className="h-3 w-3" />
            </span>
          </div>
          <div className="corners corners-amber border border-amber/25 bg-amber/6 px-4 py-3">
            <p className="text-[13.5px] leading-[1.75] whitespace-pre-wrap text-txt">{msg.content}</p>
          </div>
        </div>
      </div>
    );
  }

  const tokPerSec =
    msg.tokens && msg.durationMs ? (msg.tokens / (msg.durationMs / 1000)).toFixed(1) : null;

  return (
    <div className="anim-fade-up group flex gap-3">
      <div className="flex w-8 shrink-0 flex-col items-center pt-1">
        <div
          className={`flex h-8 w-8 items-center justify-center border ${
            msg.error
              ? "border-red/50 text-red"
              : msg.sim
                ? "border-amber/50 text-amber"
                : "border-acc/40 text-acc"
          } bg-panel`}
        >
          <IcTerminal className="h-4 w-4" />
        </div>
        <div className="mt-1 w-px flex-1 bg-gradient-to-b from-line2 to-transparent" />
      </div>

      <div className="min-w-0 flex-1 pb-1">
        <div className="mb-1 flex flex-wrap items-center gap-2 font-mono text-[9.5px] tracking-[0.22em]">
          <span className={msg.error ? "text-red" : msg.sim ? "text-amber" : "text-acc"}>
            {msg.error
              ? "ERR//RUNTIME"
              : msg.sim
                ? "SIM//CORE"
                : msg.engine === "local"
                  ? "LOCAL//WASM"
                  : "API//MODEL"}
          </span>
          {msg.model && <span className="max-w-[240px] truncate text-cyan" title={msg.model}>{msg.model}</span>}
          {msg.sim && !msg.error && (
            <span className="border border-amber/40 px-1 py-px text-[8.5px] text-amber">模拟输出</span>
          )}
          {msg.engine === "local" && !msg.error && (
            <span className="border border-acc/40 px-1 py-px text-[8.5px] text-acc">本机推理·零上传</span>
          )}
          <span className="text-faint">{new Date(msg.ts).toLocaleTimeString("zh-CN", { hour12: false })}</span>
        </div>

        {msg.error ? (
          <div className="border border-red/30 bg-red/6 px-4 py-3">
            <p className="text-[13px] leading-relaxed text-red/90">{msg.error}</p>
          </div>
        ) : (
          <div className="pr-2">
            <Markdown text={msg.content} />
            {msg.streaming && <span className="caret-block mt-1" />}
          </div>
        )}

        {!msg.streaming && !msg.error && msg.content && (
          <div className="mt-2 flex items-center gap-3 font-mono text-[9.5px] tracking-[0.18em] text-faint opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            {msg.tokens != null && <span>{msg.tokens} tok</span>}
            {msg.promptTokens != null && <span>ctx {msg.promptTokens}</span>}
            {tokPerSec && <span className="text-acc/70">{tokPerSec} tok/s</span>}
            {msg.durationMs != null && <span>{(msg.durationMs / 1000).toFixed(1)}s</span>}
            <button
              onClick={copy}
              className="ml-auto flex cursor-pointer items-center gap-1.5 transition-colors hover:text-acc"
            >
              <IcCopy className="h-3 w-3" />
              {copied ? "已复制" : "复制"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
