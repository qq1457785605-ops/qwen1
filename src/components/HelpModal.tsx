import { useEffect, useState } from "react";
import { IcCheck, IcCopy, IcX } from "./Icons";

function CopyRow({ label, cmd }: { label: string; cmd: string }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = cmd;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setOk(true);
    setTimeout(() => setOk(false), 1500);
  };
  return (
    <div className="group border border-line bg-panel/50">
      <div className="px-3 pt-2 font-mono text-[9px] tracking-[0.25em] text-faint">{label}</div>
      <div className="flex items-center gap-2 px-3 pb-2 pt-1">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11.5px] text-accb">
          {cmd}
        </code>
        <button
          onClick={copy}
          className="cursor-pointer p-1 text-faint transition-colors hover:text-acc"
          title="复制命令"
        >
          {ok ? <IcCheck className="h-3.5 w-3.5 text-acc" /> : <IcCopy className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

const RUNTIMES = [
  { name: "Ollama", port: "11434", proto: "NDJSON / OpenAI 兼容", note: "一条命令跑模型,本终端默认协议,生态最大" },
  { name: "llama.cpp", port: "8080", proto: "OpenAI 兼容", note: "万物之源,性能调优空间最大,极客首选" },
  { name: "LM Studio", port: "1234", proto: "OpenAI 兼容 /v1", note: "图形化下载与管理,内置推理服务器" },
  { name: "GPT4All", port: "4891", proto: "REST", note: "离线安装包,隐私优先,自带文档检索" },
  { name: "vLLM / SGLang", port: "8000", proto: "OpenAI 兼容", note: "PagedAttention 高吞吐,面向生产服务化" },
  { name: "Open WebUI", port: "3000", proto: "Web 前端", note: "最流行的开源对话前端,Docker 一键对接 Ollama" },
];

export function HelpModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-bg0/80 backdrop-blur-[3px]" onClick={onClose} />
      <div className="anim-fade-up corners relative flex max-h-[88vh] w-full max-w-2xl flex-col border border-line bg-bg1 shadow-[0_0_80px_rgba(82,224,140,0.08)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <div className="font-display text-[15px] font-bold tracking-[0.18em] text-txt">
              部署指南<span className="text-acc">//DEPLOY</span>
            </div>
            <div className="mt-0.5 font-mono text-[9.5px] tracking-[0.28em] text-faint">
              开源本地 AI 运行时 · 三分钟接入
            </div>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer p-1.5 text-faint transition-colors hover:bg-panel hover:text-red"
          >
            <IcX className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <section>
            <h3 className="mb-2 font-mono text-[10px] tracking-[0.3em] text-acc">STEP 01 // 安装 OLLAMA</h3>
            <div className="space-y-1.5">
              <CopyRow label="MACOS / LINUX" cmd="curl -fsSL https://ollama.com/install.sh | sh" />
              <CopyRow label="WINDOWS (WINGET)" cmd="winget install Ollama.Ollama" />
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-mono text-[10px] tracking-[0.3em] text-acc">STEP 02 // 拉取模型</h3>
            <div className="space-y-1.5">
              <CopyRow label="中文友好 · 1.9GB" cmd="ollama pull qwen2.5:3b" />
              <CopyRow label="推理增强 · 4.7GB" cmd="ollama pull deepseek-r1:7b" />
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-mono text-[10px] tracking-[0.3em] text-amber">
              STEP 03 // 放行浏览器跨域(关键)
            </h3>
            <div className="space-y-1.5">
              <CopyRow label="临时生效" cmd='OLLAMA_ORIGINS="*" ollama serve' />
              <CopyRow label="WINDOWS 永久生效" cmd='[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")' />
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
              完成后点击本终端「连接」页的<span className="text-acc"> 重连 </span>,状态栏切换为 LIVE 即为成功。
            </p>
          </section>

          <section>
            <h3 className="mb-2 font-mono text-[10px] tracking-[0.3em] text-cyan">开源生态参考//LANDSCAPE</h3>
            <div className="overflow-x-auto border border-line">
              <table className="w-full border-collapse font-mono text-[11px]">
                <thead>
                  <tr className="bg-raise text-left text-accb">
                    <th className="border-b border-line px-3 py-2 font-medium tracking-[0.15em]">运行时</th>
                    <th className="border-b border-line px-3 py-2 font-medium tracking-[0.15em]">端口</th>
                    <th className="border-b border-line px-3 py-2 font-medium tracking-[0.15em]">协议</th>
                    <th className="border-b border-line px-3 py-2 font-medium tracking-[0.15em]">定位</th>
                  </tr>
                </thead>
                <tbody>
                  {RUNTIMES.map((r) => (
                    <tr key={r.name} className="odd:bg-panel/50 even:bg-bg1">
                      <td className="px-3 py-2 text-txt">{r.name}</td>
                      <td className="px-3 py-2 text-cyan">{r.port}</td>
                      <td className="px-3 py-2 text-dim">{r.proto}</td>
                      <td className="px-3 py-2 text-faint">{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="border border-line bg-panel/50 p-3.5 font-mono text-[10.5px] leading-relaxed text-faint">
            <span className="text-acc">TIPS//</span> 快捷键:<span className="text-dim">Enter</span> 发送 ·{" "}
            <span className="text-dim">Shift+Enter</span> 换行 · <span className="text-dim">Ctrl/⌘+K</span> 打开模型库 ·{" "}
            <span className="text-dim">Esc</span> 关闭面板。所有对话仅存于浏览器 localStorage,不经任何服务器。
          </section>
        </div>
      </div>
    </div>
  );
}
