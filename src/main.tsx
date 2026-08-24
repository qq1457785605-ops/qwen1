import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

/** 错误边界:任何渲染期异常都显示诊断面板,而不是黑屏 */
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: "100vh",
            background: "#0b120e",
            color: "#d9e7db",
            fontFamily: "'JetBrains Mono', monospace",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div style={{ maxWidth: 640, width: "100%", border: "1px solid #ff6b6b", padding: 24 }}>
            <div style={{ color: "#ff6b6b", letterSpacing: "0.25em", fontSize: 11, marginBottom: 12 }}>
              NEURODECK // RUNTIME FAULT
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>界面渲染中断 — 错误已被捕获</div>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
                background: "#121c15",
                border: "1px solid #233327",
                padding: 14,
                fontSize: 11.5,
                lineHeight: 1.7,
                color: "#ffb454",
                maxHeight: 320,
                overflow: "auto",
              }}
            >
              {this.state.error.message}
              {"\n\n"}
              {this.state.error.stack}
            </pre>
            <button
              onClick={() => location.reload()}
              style={{
                marginTop: 16,
                background: "#52e08c",
                color: "#0b120e",
                border: "none",
                padding: "10px 22px",
                fontFamily: "inherit",
                fontSize: 12,
                letterSpacing: "0.2em",
                cursor: "pointer",
              }}
            >
              重新加载终端
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// 模块加载期错误兜底:脚本执行失败时把信息写到页面上,避免无声黑屏
window.addEventListener("error", (ev) => {
  if (document.getElementById("root")?.childElementCount) return; // React 已挂载则交给边界处理
  const root = document.getElementById("root");
  if (root) {
    root.innerHTML = `<div style="min-height:100vh;background:#0b120e;color:#d9e7db;font-family:'JetBrains Mono',monospace;display:flex;align-items:center;justify-content:center;padding:24px"><div style="max-width:640px;width:100%;border:1px solid #ff6b6b;padding:24px"><div style="color:#ff6b6b;letter-spacing:.25em;font-size:11px;margin-bottom:12px">NEURODECK // BOOT FAULT</div><div style="font-size:15px;font-weight:700;margin-bottom:12px">启动失败 — 资源加载异常</div><pre style="white-space:pre-wrap;word-break:break-all;background:#121c15;border:1px solid #233327;padding:14px;font-size:11.5px;line-height:1.7;color:#ffb454">${String(
      ev.message ?? ev.error ?? "unknown"
    )}\n${ev.filename ?? ""}:${ev.lineno ?? ""}</pre><button onclick="location.reload()" style="margin-top:16px;background:#52e08c;color:#0b120e;border:none;padding:10px 22px;font-family:inherit;font-size:12px;letter-spacing:.2em;cursor:pointer">重新加载终端</button></div></div>`;
  }
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
