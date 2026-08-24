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
  { name: "wllama(内置)", port: "—", proto: "WASM / WebGPU", note: "本终端默认引擎,浏览器内直跑 GGUF,零服务依赖" },
  { name: "llama.cpp", port: "8080", proto: "OpenAI 兼容", note: "GGUF 生态之源,wllama 即其 WASM 移植" },
  { name: "Ollama", port: "11434", proto: "NDJSON / OpenAI 兼容", note: "一条命令跑模型,API 模式默认协议" },
  { name: "LM Studio", port: "1234", proto: "OpenAI 兼容 /v1", note: "图形化下载与管理,内置推理服务器" },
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
              使用指南<span className="text-acc">//MANUAL</span>
            </div>
            <div className="mt-0.5 font-mono text-[9.5px] tracking-[0.28em] text-faint">
              浏览器直跑 GGUF · 三分钟开始推理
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
            <h3 className="mb-2 font-mono text-[10px] tracking-[0.3em] text-acc">
              路线 A // 零依赖:浏览器直跑(默认)
            </h3>
            <ol className="list-decimal space-y-1.5 pl-5 text-[12px] leading-relaxed text-dim marker:font-mono marker:text-acc">
              <li>
                打开<span className="text-acc">「模型舱」</span>(顶栏 WASM 按钮或 Ctrl/⌘+K);
              </li>
              <li>
                拖入任意 <span className="font-mono text-accb">.gguf</span> 文件,或点击预设从 HuggingFace
                拉载(自动缓存,离线可复用);
              </li>
              <li>状态变为 ENGINE//READY 后即可对话,推理全部发生在本机。</li>
            </ol>
          </section>

          <section>
            <h3 className="mb-2 font-mono text-[10px] tracking-[0.3em] text-cyan">获取 GGUF 文件//SOURCES</h3>
            <div className="space-y-1.5">
              <CopyRow
                label="HUGGINGFACE CLI(推荐)"
                cmd="huggingface-cli download Qwen/Qwen2.5-1.5B-Instruct-GGUF qwen2.5-1.5b-instruct-q4_k_m.gguf --local-dir ./models"
              />
              <CopyRow
                label="CURL 直链"
                cmd='curl -L -o smollm2.gguf "https://huggingface.co/ggml-org/models/resolve/main/SmolLM2-135M-Instruct-Q8_0.gguf?download=true"'
              />
              <CopyRow
                label="从已有 OLLAMA 模型导出"
                cmd="ollama cp qwen2.5:3b tmp && ollama show --modelfile tmp"
              />
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
              浏览器内存有限:建议 <span className="font-mono text-accb">≤3B</span> 参数、Q4/Q8
              量化;支持 WebGPU 的浏览器(Chrome/Edge)开启 GPU 卸载可显著提速。
            </p>
          </section>

          <section>
            <h3 className="mb-2 font-mono text-[10px] tracking-[0.3em] text-amber">
              路线 B // 可选:对接 OLLAMA API
            </h3>
            <div className="space-y-1.5">
              <CopyRow label="安装(MACOS / LINUX)" cmd="curl -fsSL https://ollama.com/install.sh | sh" />
              <CopyRow label="拉模型 + 放行浏览器跨域" cmd='OLLAMA_ORIGINS="*" ollama run qwen2.5:3b' />
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
              随后在侧栏切到 <span className="font-mono text-accb">API</span> 模式,顶栏出现 LIVE·延迟读数即为成功。此模式可调用
              7B 以上大模型,推理仍在你本机,只是经由本地端口。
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
            <span className="text-dim">Shift+Enter</span> 换行 · <span className="text-dim">Ctrl/⌘+K</span> 打开模型舱 ·{" "}
            <span className="text-dim">Esc</span> 关闭面板。会话存于浏览器 localStorage,模型文件与推理过程不经过任何服务器。
          </section>
        </div>
      </div>
    </div>
  );
}
