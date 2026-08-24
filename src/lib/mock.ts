import type { ChatMessage, ModelInfo, PullEvent, Settings, StreamChunk } from "./types";

/** SIM 模式内置模型目录(体积/量化参数贴近真实) */
export const MOCK_MODELS: ModelInfo[] = [
  { name: "qwen2.5:3b", size: 1_900_000_000, modifiedAt: new Date().toISOString(), params: "3B", quant: "Q4_K_M", family: "qwen2" },
  { name: "llama3.2:3b", size: 2_000_000_000, modifiedAt: new Date().toISOString(), params: "3B", quant: "Q4_K_M", family: "llama" },
  { name: "deepseek-r1:7b", size: 4_700_000_000, modifiedAt: new Date().toISOString(), params: "7B", quant: "Q4_K_M", family: "deepseek2" },
  { name: "gemma3:4b", size: 3_300_000_000, modifiedAt: new Date().toISOString(), params: "4B", quant: "Q4_K_M", family: "gemma3" },
];

export const PULLABLE: { name: string; size: string; tag: string }[] = [
  { name: "qwen2.5-coder:7b", size: "4.7 GB", tag: "代码" },
  { name: "mistral-nemo:12b", size: "7.1 GB", tag: "通用" },
  { name: "llama3.1:8b", size: "4.7 GB", tag: "通用" },
  { name: "phi4-mini:3.8b", size: "2.2 GB", tag: "轻量" },
  { name: "deepseek-r1:14b", size: "9.0 GB", tag: "推理" },
  { name: "qwen2.5:14b", size: "9.0 GB", tag: "通用" },
];

/* ---------------- 回复语料 ---------------- */

const REPLIES: { re: RegExp; make: (q: string, model: string, s: Settings) => string }[] = [
  {
    re: /(你好|您好|hi|hello|hey|在吗|你是谁)/i,
    make: (_q, model) => `你好,我是运行在 **NEURODECK** 终端里的本地助手,当前挂载模型 \` ${model} \`。

与云端服务不同,我的每一次推理都发生在**你自己的硬件**上——没有网络请求、没有数据上传、没有 token 计费。

你可以试试:
- 问我本地部署相关的问题(Ollama、量化、显存选型)
- 让我写一段调用本地 API 的代码
- 点击右上角 \`LIB\` 拉取新的开源模型

> 当前处于 **SIM 模拟模式**。连接本地 Ollama 后,这里会切换为真实模型推理。`,
  },
  {
    re: /(ollama|部署|安装|怎么跑|本地搭建|install)/i,
    make: () => `## 本地部署路线图

开源本地 AI 的主流方案是 **Ollama**(最简单)+ **llama.cpp**(最灵活)+ **LM Studio**(图形化)。以 Ollama 为例,三步完成:

**1. 安装运行时**

\`\`\`bash
# macOS / Linux
curl -fsSL https://ollama.com/install.sh | sh

# Windows:从 ollama.com 下载安装包
# 验证
ollama --version
\`\`\`

**2. 拉取并运行模型**

\`\`\`bash
ollama pull qwen2.5:3b      # 中文能力强,1.9GB
ollama run qwen2.5:3b       # 命令行直接对话
\`\`\`

**3. 让浏览器能访问(关键一步)**

\`\`\`bash
# Linux:编辑 systemd 服务加入
Environment="OLLAMA_ORIGINS=*"

# macOS
launchctl setenv OLLAMA_ORIGINS "*"

# Windows PowerShell
[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")
\`\`\`

之后本终端会自动探测 \`127.0.0.1:11434\` 并切换为 **LIVE 模式**,直接调用 \`/api/chat\` 流式接口。`,
  },
  {
    re: /(gguf|量化|quant|Q4|Q8|精度)/i,
    make: () => `## GGUF 与量化:本地推理的基石

**GGUF**(GPT-Generated Unified Format)是 llama.cpp 生态的模型文件格式,它把权重、分词器和元数据打包进单个文件,并原生支持**量化**。

量化的本质:用更少的比特存储每个权重,以微小的精度损失换取数倍的体积/显存节省。

| 量化档位 | 每权重比特 | 7B 模型体积 | 特点 |
|---|---|---|---|
| \`Q8_0\` | 8 bit | ~7.2 GB | 几乎无损 |
| \`Q5_K_M\` | 5 bit | ~4.8 GB | 均衡之选 |
| \`Q4_K_M\` | 4 bit | ~4.4 GB | **社区默认**,性价比最高 |
| \`Q2_K\` | 2 bit | ~2.7 GB | 明显降智,仅限极限场景 |

选择建议:
1. **显存 ≥ 模型体积** → 全层 GPU 推理,速度最快
2. 放不下时用 \`-ngl\` 参数部分卸载到 GPU,其余走 CPU
3. 日常对话选 \`Q4_K_M\`,代码/数学任务尽量 \`Q5\` 以上

> 经验法则:Q4_K_M 相对 FP16 的基准损失通常 < 1%,肉眼几乎不可辨。`,
  },
  {
    re: /(python|代码|示例|脚本|api 调用|stream)/i,
    make: (_q, model) => `下面是一个**零依赖**的 Python 流式调用示例,直接对接 Ollama 的 NDJSON 接口:

\`\`\`python
import json, urllib.request

def chat_stream(prompt: str, model: str = "${model}"):
    req = urllib.request.Request(
        "http://127.0.0.1:11434/api/chat",
        data=json.dumps({
            "model": model,
            "stream": True,
            "messages": [{"role": "user", "content": prompt}],
        }).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req) as resp:
        for line in resp:
            if not line.strip():
                continue
            chunk = json.loads(line)
            print(chunk["message"]["content"], end="", flush=True)
            if chunk.get("done"):
                break

chat_stream("用一句话解释什么是 KV Cache")
\`\`\`

如果偏好 OpenAI 兼容协议(Ollama 和 LM Studio 都支持):

\`\`\`python
from openai import OpenAI

client = OpenAI(base_url="http://127.0.0.1:11434/v1", api_key="ollama")
stream = client.chat.completions.create(
    model="${model}",
    messages=[{"role": "user", "content": "你好"}],
    stream=True,
)
for part in stream:
    print(part.choices[0].delta.content or "", end="")
\`\`\`

本终端使用的正是第一种 NDJSON 协议——你可以在浏览器开发者工具里观察到逐行返回的 chunk。`,
  },
  {
    re: /(显存|vram|内存|配置|推荐|跑什么|选型|带得动)/i,
    make: () => `## 按显存选模型(Q4_K_M 量化基准)

- **8GB 显存**:3B~7B 全速,如 \`qwen2.5:7b\`、\`llama3.1:8b\`(需关部分后台占用)
- **12GB 显存**:7B~8B 舒适,可尝试 \`mistral-nemo:12b\` 的 Q4
- **16GB 显存**:13B~14B 可用,如 \`qwen2.5:14b\`,7B 可上 \`Q6/Q8\` 高精度
- **24GB 显存**:单卡天花板,可跑 30B 级 Q4 或 70B 的 Q2/Q3
- **纯 CPU(16GB+ 内存)**:3B~7B 可用,速度约 5~15 tok/s,胜在稳定

估算公式:

\`\`\`text
所需显存(GB) ≈ 参数量(B) × 每权重比特 ÷ 8 × 1.15
              + 上下文 KV Cache(通常 0.5~2 GB)
\`\`\`

实用建议:
1. 中文场景优先 **Qwen2.5 系列**,同尺寸下中文理解明显领先
2. 代码任务选 \`qwen2.5-coder\` 或 \`deepseek-coder-v2\`
3. 推理/数学选 \`deepseek-r1\` 蒸馏版
4. 不确定就从 \`qwen2.5:3b\` 开始——它小到任何现代笔记本都能流畅运行`,
  },
  {
    re: /(rag|知识库|向量|embedding|检索增强)/i,
    make: () => `## 本地 RAG:让模型读懂你的文档

**RAG**(检索增强生成)= 向量检索 + 提示注入。全程可以跑在本地:

\`\`\`text
文档 → 切片(Chunking) → Embedding 向量化 → 存入向量库
                                              ↓
用户提问 → 向量化 → 相似度检索 Top-K → 拼入 Prompt → 本地 LLM 生成
\`\`\`

推荐的纯开源组合:

1. **一站式**:AnythingLLM、Open WebUI、Dify(均支持 Ollama 后端)
2. **轻量自建**:\`chromadb\` / \`sqlite-vec\` + \`nomic-embed-text\`(Ollama 可直接拉取的 embedding 模型)
3. **代码级**:LangChain / LlamaIndex + \`OllamaEmbeddings\`

\`\`\`bash
ollama pull nomic-embed-text   # 137MB 的向量模型
ollama pull qwen2.5:3b         # 生成模型
\`\`\`

关键参数:
- 切片大小 **300~800 token**,重叠 10%~15%
- Top-K 取 **3~5**,太多会稀释注意力
- 用 \`/api/embed\` 接口批量生成向量

> 本地 RAG 的最大优势:合同、病历、代码库等敏感数据**永不离开磁盘**。`,
  },
  {
    re: /(lm ?studio|llama\.cpp|gpt4all|vllm|开源|对比|方案)/i,
    make: () => `## 开源本地 AI 运行时横评

- **Ollama** — \`127.0.0.1:11434\` · NDJSON / OpenAI 兼容
  一条命令跑模型,生态最大,本终端默认协议。适合 90% 的用户。
- **llama.cpp** — 万物之源,C/C++ 实现
  \`llama-server -m model.gguf --port 8080\`,参数最全、性能调优空间最大,极客首选。
- **LM Studio** — \`127.0.0.1:1234/v1\` · OpenAI 兼容
  图形化下载/量化/对话,内置服务器,适合不想碰命令行的用户。
- **GPT4All** — 离线安装包,隐私优先,自带本地文档检索。
- **vLLM / SGLang** — 面向生产的高吞吐推理引擎,PagedAttention 加持,适合多并发服务化部署。
- **Open WebUI** — 最流行的开源前端,一条 Docker 命令对接 Ollama。

选择决策树:

\`\`\`text
要最快上手        → Ollama
要极致性能/定制   → llama.cpp
要图形界面        → LM Studio
要多用户服务化    → vLLM + OpenAI 兼容前端
\`\`\`

这些方案都围绕 **GGUF 生态**,模型文件可以互通,不存在锁定。`,
  },
];

function fallback(q: string, model: string, s: Settings): string {
  const short = q.length > 42 ? `${q.slice(0, 42)}…` : q;
  return `收到问题:「${short}」

当前由 **SIM 内置引擎**(规则合成)应答,挂载模型槽位 \` ${model} \`,采样参数 \`temperature=${s.temperature}\` / \`top_p=${s.topP}\`。

要获得真实推理,请接入本地运行时:

\`\`\`bash
# 1) 安装 Ollama(macOS / Linux)
curl -fsSL https://ollama.com/install.sh | sh

# 2) 拉取一个中文友好的小模型
ollama pull qwen2.5:3b

# 3) 放行浏览器跨域
OLLAMA_ORIGINS=* ollama serve
\`\`\`

连接成功后状态栏会从 **SIM** 切换为 **LIVE**,同样的问题将由本地 GPU/CPU 真实计算回答。

也可以先问这些,我内置了完整答案:
- 本地部署的完整步骤是什么?
- GGUF 和量化怎么选?
- 我的显存适合跑什么模型?
- 什么是本地 RAG?`;
}

export function chooseReply(q: string, model: string, s: Settings): string {
  for (const r of REPLIES) {
    if (r.re.test(q)) return r.make(q, model, s);
  }
  return fallback(q, model, s);
}

/* ---------------- 流式模拟 ---------------- */

const TOKEN_RE = /[\u4e00-\u9fff]|[A-Za-z0-9_]+|\s+|[^\s\u4e00-\u9fff]/g;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function* mockChatStream(
  history: ChatMessage[],
  s: Settings,
  model: string,
  signal: AbortSignal
): AsyncGenerator<StreamChunk> {
  const last = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
  const text = chooseReply(last, model, s);

  // 模拟"思考"延迟
  const t0 = performance.now();
  await sleep(380 + Math.random() * 420);

  const parts = text.match(TOKEN_RE) ?? [text];
  for (let i = 0; i < parts.length; i++) {
    if (signal.aborted) throw new DOMException("aborted", "AbortError");
    const p = parts[i];
    yield { delta: p, done: false };
    // 中文逐字,英文按词;随机突发停顿模拟真实解码节奏
    let d = /^\s$/.test(p) ? 4 : /[\u4e00-\u9fff]/.test(p) ? 16 + Math.random() * 26 : 22 + Math.random() * 34;
    if (i % 90 === 89) d += 260;
    await sleep(d);
  }

  const elapsedMs = performance.now() - t0;
  yield {
    delta: "",
    done: true,
    evalCount: parts.length,
    promptEvalCount: Math.max(8, Math.round(last.length / 2)),
    evalDuration: Math.round(elapsedMs * 1_000_000),
  };
}

/** 模拟模型拉取进度 */
export async function* mockPull(name: string, signal: AbortSignal): AsyncGenerator<PullEvent> {
  yield { status: "pulling manifest" };
  await sleep(500);
  yield { status: "downloading " + name, digest: "sha256:9f4c8b2e…", pct: 0 };
  for (let pct = 0; pct <= 100; pct += 2 + Math.floor(Math.random() * 5)) {
    if (signal.aborted) throw new DOMException("aborted", "AbortError");
    yield { status: "downloading " + name, digest: "sha256:9f4c8b2e…", pct: Math.min(100, pct) };
    await sleep(60 + Math.random() * 90);
  }
  yield { status: "verifying sha256 digest", pct: 100 };
  await sleep(420);
  yield { status: "success", pct: 100 };
}
