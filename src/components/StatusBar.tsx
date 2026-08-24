import { useEffect, useState } from "react";
import type { ConnState } from "../lib/types";
import { formatClock } from "../lib/types";

interface Props {
  conn: ConnState;
  effMode: "live" | "sim";
  host: string;
  model: string;
  sessions: number;
  msgs: number;
  streaming: boolean;
  rate: number;
}

export function StatusBar(p: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const cell = "flex items-center gap-1.5 whitespace-nowrap";

  return (
    <footer className="relative z-10 flex h-8 shrink-0 items-center gap-5 overflow-hidden border-t border-line bg-bg1/90 px-4 font-mono text-[10px] tracking-[0.14em] text-faint">
      <span className={cell}>
        <span
          className={`h-1.5 w-1.5 ${p.effMode === "live" ? "bg-acc" : "bg-amber"}`}
          style={{ animation: `${p.effMode === "live" ? "pulseDot" : "pulseDotAmber"} 2s infinite` }}
        />
        <span className={p.effMode === "live" ? "text-acc" : "text-amber"}>
          {p.effMode === "live" ? "LINK:OLLAMA" : "LINK:SIM-CORE"}
        </span>
      </span>

      <span className={`${cell} hidden sm:flex`}>
        <span className="text-line2">▸</span>
        {p.host.replace(/^https?:\/\//, "")}
        {p.conn.status === "online" && <span className="text-dim">({p.conn.ping}ms)</span>}
      </span>

      <span className={`${cell} hidden md:flex`}>
        <span className="text-line2">▸</span>
        MODEL:<span className="text-cyan">{p.model}</span>
      </span>

      <span className={cell}>
        <span className="text-line2">▸</span>
        S:{String(p.sessions).padStart(2, "0")} M:{String(p.msgs).padStart(3, "0")}
      </span>

      <span className={`${cell} ml-auto ${p.streaming ? "text-acc" : ""}`}>
        {p.streaming ? (
          <>
            <span className="caret-block h-3 w-2" style={{ animationDuration: "0.7s" }} />
            GEN {p.rate > 0 ? `${p.rate.toFixed(1)}` : "--.-"} tok/s
          </>
        ) : (
          <span className="hidden sm:inline">IDLE//READY</span>
        )}
      </span>

      <span className={`${cell} hidden lg:flex`}>
        UP {formatClock(now - ((window as any).__nd_boot ?? now))}
      </span>

      <span className={`${cell} text-dim`}>
        {new Date(now).toLocaleTimeString("zh-CN", { hour12: false })}
      </span>
    </footer>
  );
}
