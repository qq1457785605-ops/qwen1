import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage, ConnState, ModelInfo, Session, Settings, ToastMsg } from "./lib/types";
import { uid } from "./lib/types";
import { chatStream, deleteModel, listModels, pullModel, testConnection } from "./lib/ollama";
import { MOCK_MODELS, mockChatStream, mockPull } from "./lib/mock";
import { Ambient } from "./components/Ambient";
import { BootScreen } from "./components/BootScreen";
import { Sidebar } from "./components/Sidebar";
import { ChatView } from "./components/ChatView";
import { StatusBar } from "./components/StatusBar";
import { Drawer, type DrawerTab, type PullState } from "./components/Drawer";
import { HelpModal } from "./components/HelpModal";
import { IcBook, IcChip, IcCube, IcLink, IcLogo, IcPlus, IcRefresh, IcSliders } from "./components/Icons";

const LS_KEY = "neurodeck.v1";

const DEFAULT_SETTINGS: Settings = {
  host: "http://127.0.0.1:11434",
  mode: "auto",
  model: "qwen2.5:3b",
  temperature: 0.7,
  topP: 0.9,
  numCtx: 4096,
  seed: 42,
  system: "",
};

interface Persisted {
  sessions: Session[];
  activeId: string;
  settings: Settings;
}

function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return {
        sessions: Array.isArray(d.sessions) ? d.sessions : [],
        activeId: typeof d.activeId === "string" ? d.activeId : "",
        settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
      };
    }
  } catch {
    /* 数据损坏时回退默认 */
  }
  return { sessions: [], activeId: "", settings: DEFAULT_SETTINGS };
}

export default function App() {
  const init = useMemo(loadPersisted, []);
  const [booted, setBooted] = useState(false);
  const [sessions, setSessions] = useState<Session[]>(init.sessions);
  const [activeId, setActiveId] = useState<string>(init.activeId);
  const [settings, setSettings] = useState<Settings>(init.settings);

  const [conn, setConn] = useState<ConnState>({ status: "checking" });
  const [liveModels, setLiveModels] = useState<ModelInfo[]>([]);
  const [simModels, setSimModels] = useState<ModelInfo[]>(MOCK_MODELS);
  const [drawerTab, setDrawerTab] = useState<DrawerTab | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [pull, setPull] = useState<PullState | null>(null);
  const [rate, setRate] = useState(0);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;

  /* ---------------- toast ---------------- */
  const toast = useCallback((text: string, kind: ToastMsg["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, text, kind }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  /* ---------------- 连接探测 ---------------- */
  const probe = useCallback(
    async (host: string, manual = false) => {
      setConn({ status: "checking" });
      try {
        const r = await testConnection(host);
        setConn({ status: "online", ping: r.ping, version: r.version });
        try {
          setLiveModels(await listModels(host));
        } catch {
          setLiveModels([]);
        }
        if (manual) toast(`已连接 Ollama v${r.version} · ${r.ping}ms`, "ok");
        return true;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setConn({ status: "offline", error: msg });
        setLiveModels([]);
        if (manual) toast("连接失败:服务未响应", "err");
        return false;
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!booted) return;
    (window as any).__nd_boot = Date.now();
    probe(settings.host);
  }, [booted, settings.host, probe]);

  /* ---------------- 派生状态 ---------------- */
  const effMode: "live" | "sim" =
    settings.mode === "sim" ? "sim" : conn.status === "online" ? "live" : "sim";

  const models = useMemo(
    () => (effMode === "live" ? liveModels : simModels),
    [effMode, liveModels, simModels]
  );

  // 所选模型不在注册表时自动回落
  useEffect(() => {
    if (models.length > 0 && !models.some((m) => m.name === settings.model)) {
      setSettings((s) => ({ ...s, model: models[0].name }));
    }
  }, [models, settings.model]);

  /* ---------------- 持久化(流式期间暂停写入) ---------------- */
  useEffect(() => {
    if (streaming) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ sessions, activeId, settings }));
    } catch {
      /* 配额满时静默 */
    }
  }, [sessions, activeId, settings, streaming]);

  /* ---------------- 全局快捷键 ---------------- */
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDrawerTab((t) => (t === "models" ? null : "models"));
      }
      if (e.key === "Escape") {
        setDrawerTab(null);
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  /* ---------------- 会话操作 ---------------- */
  const newSession = () => {
    const s: Session = { id: uid(), title: "新会话", createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    setSessions((prev) => [s, ...prev]);
    setActiveId(s.id);
  };

  const deleteSession = (id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (id === activeId) setActiveId(next[0]?.id ?? "");
      return next;
    });
    toast("会话已删除", "warn");
  };

  const patchMsg = useCallback((sid: string, mid: string, fn: (m: ChatMessage) => ChatMessage) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id !== sid ? s : { ...s, messages: s.messages.map((m) => (m.id === mid ? fn(m) : m)) }
      )
    );
  }, []);

  /* ---------------- 发送与流式推理 ---------------- */
  const send = async (text: string) => {
    if (streaming) return;
    const now = Date.now();
    const targetId = activeId || uid();
    const userMsg: ChatMessage = { id: uid(), role: "user", content: text, ts: now };
    const asstId = uid();
    const asst: ChatMessage = {
      id: asstId,
      role: "assistant",
      content: "",
      ts: now + 1,
      model: settings.model,
      sim: effMode === "sim",
      streaming: true,
    };

    const prevSession = sessionsRef.current.find((s) => s.id === targetId);
    const history = [...(prevSession?.messages ?? []), userMsg];

    setActiveId(targetId);
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === targetId);
      if (exists) {
        return prev.map((s) =>
          s.id === targetId
            ? {
                ...s,
                title: s.messages.length === 0 ? text.slice(0, 28) : s.title,
                updatedAt: now,
                messages: [...s.messages, userMsg, asst],
              }
            : s
        );
      }
      return [
        { id: targetId, title: text.slice(0, 28), createdAt: now, updatedAt: now, messages: [userMsg, asst] },
        ...prev,
      ];
    });

    if (settings.mode === "live" && effMode === "sim") {
      toast("本地服务离线,已降级为 SIM 引擎", "warn");
    }

    setStreaming(true);
    setRate(0);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const t0 = performance.now();
    let chars = 0;

    try {
      const gen =
        effMode === "live"
          ? chatStream({ host: settings.host, model: settings.model, history, settings, signal: ctrl.signal })
          : mockChatStream(history, settings, settings.model, ctrl.signal);

      let evalCount: number | undefined;
      let promptEval: number | undefined;
      let evalDur: number | undefined;

      for await (const chunk of gen) {
        if (chunk.delta) {
          chars += chunk.delta.length;
          setRate(chars / ((performance.now() - t0) / 1000));
          patchMsg(targetId, asstId, (m) => ({ ...m, content: m.content + chunk.delta }));
        }
        if (chunk.done) {
          if (chunk.evalCount != null) evalCount = chunk.evalCount;
          if (chunk.promptEvalCount != null) promptEval = chunk.promptEvalCount;
          if (chunk.evalDuration != null) evalDur = chunk.evalDuration;
        }
      }

      const durMs = performance.now() - t0;
      patchMsg(targetId, asstId, (m) => ({
        ...m,
        streaming: false,
        tokens: evalCount ?? chars,
        promptTokens: promptEval,
        durationMs: evalDur ? evalDur / 1_000_000 : durMs,
      }));
    } catch (e) {
      const aborted =
        (e instanceof DOMException && e.name === "AbortError") ||
        (e instanceof Error && e.message === "aborted");
      if (aborted) {
        patchMsg(targetId, asstId, (m) => ({
          ...m,
          streaming: false,
          error: m.content ? undefined : "生成已停止",
        }));
        toast("已停止生成", "warn");
      } else {
        const msg = e instanceof Error ? e.message : String(e);
        patchMsg(targetId, asstId, (m) => ({ ...m, streaming: false, content: "", error: msg }));
        toast("推理失败,详见消息内的错误信息", "err");
      }
    } finally {
      setStreaming(false);
      setRate(0);
      abortRef.current = null;
      setSessions((prev) => prev.map((s) => (s.id === targetId ? { ...s, updatedAt: Date.now() } : s)));
    }
  };

  const stop = () => abortRef.current?.abort();

  /* ---------------- 模型拉取 / 删除 ---------------- */
  const doPull = async (name: string) => {
    if (pull) return;
    setDrawerTab("models");
    setPull({ name, status: "resolving manifest…", pct: 0 });
    const ctrl = new AbortController();
    try {
      const gen = effMode === "live" ? pullModel(settings.host, name, ctrl.signal) : mockPull(name, ctrl.signal);
      for await (const ev of gen) setPull({ name, status: ev.status, pct: ev.pct });
      if (effMode === "live") {
        try {
          setLiveModels(await listModels(settings.host));
        } catch {
          /* noop */
        }
      } else {
        setSimModels((prev) =>
          prev.some((m) => m.name === name)
            ? prev
            : [
                ...prev,
                {
                  name,
                  size: Math.round(3.2e9 + Math.random() * 4.5e9),
                  modifiedAt: new Date().toISOString(),
                  params: "—",
                  quant: "Q4_K_M",
                  family: "gguf",
                },
              ]
        );
      }
      toast(`模型 ${name} 拉取完成`, "ok");
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      if (!aborted) toast(`拉取失败:${e instanceof Error ? e.message : String(e)}`, "err");
    } finally {
      setPull(null);
    }
  };

  const doDeleteModel = async (name: string) => {
    if (effMode === "live") {
      try {
        await deleteModel(settings.host, name);
        setLiveModels((prev) => prev.filter((m) => m.name !== name));
      } catch (e) {
        toast(e instanceof Error ? e.message : "删除失败", "err");
        return;
      }
    } else {
      setSimModels((prev) => prev.filter((m) => m.name !== name));
    }
    if (settings.model === name) {
      const rest = models.filter((m) => m.name !== name);
      setSettings((s) => ({ ...s, model: rest[0]?.name ?? "" }));
    }
    toast(`已删除 ${name}`, "warn");
  };

  /* ---------------- 渲染 ---------------- */
  const activeSession = sessions.find((s) => s.id === activeId) ?? null;
  const totalMsgs = sessions.reduce((acc, s) => acc + s.messages.length, 0);

  const iconBtn =
    "cursor-pointer border border-line bg-panel p-2 text-dim transition-all duration-150 hover:border-acc/60 hover:text-acc hover:shadow-[0_0_14px_rgba(82,224,140,0.15)]";

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <Ambient />

      {!booted && <BootScreen onDone={() => setBooted(true)} />}

      <div className="relative z-10 flex min-h-0 flex-1">
        <Sidebar
          sessions={sessions}
          activeId={activeId}
          onSelect={setActiveId}
          onNew={newSession}
          onDelete={deleteSession}
          mode={settings.mode}
          onMode={(m) => setSettings((s) => ({ ...s, mode: m }))}
          conn={conn}
          effMode={effMode}
          onOpenHelp={() => setHelpOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* 顶部 HUD 栏 */}
          <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-bg1/80 px-4 backdrop-blur-sm">
            <div className="flex items-center gap-2 md:hidden">
              <IcLogo className="h-5 w-5 text-acc" />
              <span className="font-display text-[13px] font-bold tracking-[0.12em] text-txt">
                NEURO<span className="text-acc">DECK</span>
              </span>
            </div>

            {/* 移动端会话切换 */}
            <div className="flex min-w-0 items-center gap-2 md:hidden">
              <select
                value={activeId}
                onChange={(e) => setActiveId(e.target.value)}
                className="max-w-[38vw] truncate border border-line bg-panel px-2 py-1 font-mono text-[11px] text-dim focus:outline-none"
              >
                {sessions.length === 0 && <option value="">无会话</option>}
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              <button onClick={newSession} className={iconBtn} title="新建会话">
                <IcPlus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="hidden min-w-0 items-center gap-2.5 md:flex">
              <IcChip className="h-4 w-4 shrink-0 text-acc/70" />
              <div className="min-w-0">
                <div className="truncate font-display text-[13.5px] font-semibold tracking-[0.06em] text-txt">
                  {activeSession ? activeSession.title : "待命 // STANDBY"}
                </div>
                <div className="font-mono text-[8.5px] tracking-[0.3em] text-faint">
                  SESSION//{activeSession ? activeSession.id.slice(0, 8).toUpperCase() : "--------"}
                </div>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                onClick={() => setDrawerTab("link")}
                className={`flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[10px] tracking-[0.18em] transition-all ${
                  effMode === "live"
                    ? "border-acc/40 bg-acc/6 text-acc"
                    : "border-amber/40 bg-amber/6 text-amber"
                }`}
                title="连接诊断"
              >
                <span className="h-1.5 w-1.5 bg-current" style={{ animation: "pulseDot 2s infinite" }} />
                {effMode === "live" ? `LIVE${conn.ping ? ` ${conn.ping}ms` : ""}` : "SIM"}
              </button>

              <button onClick={() => setDrawerTab("models")} className={iconBtn} title="模型库 (Ctrl+K)">
                <IcCube className="h-4 w-4" />
              </button>
              <button onClick={() => setDrawerTab("params")} className={iconBtn} title="推理参数">
                <IcSliders className="h-4 w-4" />
              </button>
              <button onClick={() => setDrawerTab("link")} className={`${iconBtn} hidden sm:block`} title="连接设置">
                <IcLink className="h-4 w-4" />
              </button>
              <button
                onClick={() => probe(settings.host, true)}
                disabled={conn.status === "checking"}
                className={`${iconBtn} hidden sm:block disabled:opacity-40`}
                title="重新探测本地服务"
              >
                <IcRefresh className={`h-4 w-4 ${conn.status === "checking" ? "animate-spin" : ""}`} />
              </button>
              <button onClick={() => setHelpOpen(true)} className={iconBtn} title="部署指南">
                <IcBook className="h-4 w-4" />
              </button>
            </div>
          </header>

          <ChatView
            session={activeSession}
            model={settings.model || "—"}
            effMode={effMode}
            host={settings.host}
            streaming={streaming}
            onSend={send}
            onStop={stop}
            onOpenModels={() => setDrawerTab("models")}
          />
        </div>
      </div>

      <StatusBar
        conn={conn}
        effMode={effMode}
        host={settings.host}
        model={settings.model || "—"}
        sessions={sessions.length}
        msgs={totalMsgs}
        streaming={streaming}
        rate={rate}
      />

      <Drawer
        tab={drawerTab}
        onTab={setDrawerTab}
        onClose={() => setDrawerTab(null)}
        effMode={effMode}
        models={models}
        selected={settings.model}
        onSelect={(name) => {
          setSettings((s) => ({ ...s, model: name }));
          toast(`已切换模型 → ${name}`, "ok");
        }}
        onDeleteModel={doDeleteModel}
        onRefresh={() => {
          if (effMode === "live") {
            listModels(settings.host)
              .then((ms) => {
                setLiveModels(ms);
                toast(`注册表已刷新 · ${ms.length} 个模型`, "ok");
              })
              .catch(() => toast("刷新失败", "err"));
          } else {
            toast("SIM 目录为静态数据", "warn");
          }
        }}
        pull={pull}
        onPull={doPull}
        settings={settings}
        onSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
        onResetParams={() => {
          setSettings((s) => ({
            ...s,
            temperature: DEFAULT_SETTINGS.temperature,
            topP: DEFAULT_SETTINGS.topP,
            numCtx: DEFAULT_SETTINGS.numCtx,
            seed: DEFAULT_SETTINGS.seed,
            system: DEFAULT_SETTINGS.system,
          }));
          toast("参数已恢复默认", "ok");
        }}
        conn={conn}
        onHostChange={(h) => setSettings((s) => ({ ...s, host: h.replace(/\/+$/, "") }))}
        onReconnect={() => probe(settings.host, true)}
      />

      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}

      {/* toast 堆栈 */}
      <div className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[300px] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`anim-slide-r border-l-2 bg-panel/95 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-sm ${
              t.kind === "ok"
                ? "border-acc text-acc"
                : t.kind === "warn"
                  ? "border-amber text-amber"
                  : "border-red text-red"
            }`}
          >
            <span className="mr-2 text-[9px] tracking-[0.25em] opacity-70">
              {t.kind === "ok" ? "SYS//" : t.kind === "warn" ? "WRN//" : "ERR//"}
            </span>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
