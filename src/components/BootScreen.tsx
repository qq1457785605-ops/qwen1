import { useEffect, useRef, useState } from "react";
import { IcLogo } from "./Icons";

const LINES = [
  "NEURODECK BIOS v2.4.1 — 本地智能终端",
  "MEM CHECK ............... 32768 MB  OK",
  "GPU PROBE ............... CUDA:0 [READY]  OK",
  "RUNTIME ................. OLLAMA://127.0.0.1:11434",
  "MODEL REGISTRY .......... 4 个本地模型已挂载",
  "KV CACHE ................ 已分配 4096 ctx",
  "TELEMETRY ............... DISABLED (离线无上报)",
  "BOOT SEQUENCE COMPLETE — 正在进入终端 ▮",
];

const FULL = LINES.join("\n");

export function BootScreen({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    const iv = setInterval(() => {
      setN((prev) => {
        if (prev >= FULL.length) {
          clearInterval(iv);
          return prev;
        }
        const ch = FULL[prev];
        // 行末停顿更久
        return prev + (ch === "\n" ? 1 : Math.random() < 0.24 ? 2 : 1);
      });
    }, 14);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (n >= FULL.length && !doneRef.current) {
      doneRef.current = true;
      const t1 = setTimeout(() => setLeaving(true), 500);
      const t2 = setTimeout(onDone, 950);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [n, onDone]);

  const skip = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    setTimeout(onDone, 320);
  };

  const pct = Math.min(100, Math.round((n / FULL.length) * 100));

  return (
    <div
      onClick={skip}
      className={`fixed inset-0 z-50 cursor-pointer bg-bg0 transition-opacity duration-500 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex h-full flex-col items-center justify-center px-6 md:flex-row md:justify-center md:gap-20">
        {/* 左侧:标识 */}
        <div className="anim-flicker mb-10 select-none md:mb-0 md:text-right">
          <div className="flex items-center justify-center gap-4 md:justify-end">
            <IcLogo className="h-14 w-14 text-acc" />
            <div>
              <div className="font-display text-4xl font-bold tracking-[0.14em] text-txt md:text-5xl">
                NEURO<span className="text-acc">DECK</span>
              </div>
              <div className="mt-1 font-mono text-[11px] tracking-[0.42em] text-faint">
                LOCAL·AI·TERMINAL
              </div>
            </div>
          </div>
          <div className="mt-6 font-mono text-[11px] tracking-[0.2em] text-dim">
            本地推理 // 零数据出域 // 开源运行时
          </div>
        </div>

        {/* 右侧:终端自检 */}
        <div className="w-full max-w-xl">
          <div className="corners border border-line bg-bg1/90 p-5">
            <div className="mb-3 flex items-center justify-between border-b border-line pb-2">
              <span className="font-mono text-[10px] tracking-[0.3em] text-faint">
                SYS//BOOT.LOG
              </span>
              <span className="font-mono text-[10px] tracking-[0.2em] text-acc">{pct}%</span>
            </div>
            <pre className="h-52 overflow-hidden font-mono text-[12px] leading-[1.75] text-acc/90 whitespace-pre-wrap">
              {FULL.slice(0, n)}
              <span className="caret-block" />
            </pre>
            <div className="mt-4 h-[3px] w-full bg-raise">
              <div
                className="stripes h-full transition-[width] duration-100"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[10px] tracking-[0.25em] text-faint">
              <span>按任意处跳过</span>
              <span className="text-amber">SKIP ▸</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
