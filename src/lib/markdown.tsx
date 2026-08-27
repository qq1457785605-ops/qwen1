import { Fragment, useState, type ReactNode } from "react";

/** 行内解析: `code` / **bold** / *italic* / [link](url) */
function inline(s: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`\n]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(s)) !== null) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const tok = m[0];
    const key = `${keyBase}-${i++}`;
    if (tok.startsWith("`")) {
      out.push(
        <code key={key} className="inline">
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith("**")) {
      out.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith("[")) {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok);
      if (mm)
        out.push(
          <a key={key} href={mm[2]} target="_blank" rel="noreferrer">
            {mm[1]}
          </a>
        );
      else out.push(tok);
    } else {
      out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    }
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

function TextBlock({ text, keyBase }: { text: string; keyBase: string }) {
  const lines = text.split("\n");
  const nodes: ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i];
    const key = `${keyBase}-b${k++}`;

    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const content = inline(h[2], key);
      if (level === 1) nodes.push(<h1 key={key}>{content}</h1>);
      else if (level === 2) nodes.push(<h2 key={key}>{content}</h2>);
      else nodes.push(<h3 key={key}>{content}</h3>);
      i++;
      continue;
    }
    if (/^\s*([-*])\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\s*([-*])\s+/.test(lines[i])) {
        const it = /^\s*[-*]\s+(.*)$/.exec(lines[i])!;
        items.push(<li key={`${key}-${items.length}`}>{inline(it[1], `${key}-${items.length}`)}</li>);
        i++;
      }
      nodes.push(<ul key={key}>{items}</ul>);
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const it = /^\s*\d+[.)]\s+(.*)$/.exec(lines[i])!;
        items.push(<li key={`${key}-${items.length}`}>{inline(it[1], `${key}-${items.length}`)}</li>);
        i++;
      }
      nodes.push(<ol key={key}>{items}</ol>);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      nodes.push(
        <blockquote key={key}>
          <p>{inline(buf.join(" "), key)}</p>
        </blockquote>
      );
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      nodes.push(<hr key={key} />);
      i++;
      continue;
    }
    // 表格:| a | b |
    if (/^\s*\|.*\|\s*$/.test(line)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        const cells = lines[i]
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
        // 跳过分隔行 |---|---|
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      nodes.push(
        <div key={key} className="my-2 overflow-x-auto border border-line">
          <table className="w-full border-collapse font-mono text-[12px]">
            {rows.map((r, ri) => (
              <tr key={ri} className={ri === 0 ? "bg-raise text-accb" : "odd:bg-panel even:bg-bg1"}>
                {r.map((c, ci) =>
                  ri === 0 ? (
                    <th key={ci} className="border border-line px-2.5 py-1.5 text-left font-medium">
                      {inline(c, `${key}-${ri}-${ci}`)}
                    </th>
                  ) : (
                    <td key={ci} className="border border-line px-2.5 py-1.5 text-dim">
                      {inline(c, `${key}-${ri}-${ci}`)}
                    </td>
                  )
                )}
              </tr>
            ))}
          </table>
        </div>
      );
      continue;
    }
    // 普通段落(合并相邻非空行)
    const buf = [line];
    i++;
    while (
      i < lines.length &&
      !/^\s*$/.test(lines[i]) &&
      !/^(#{1,3})\s/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^\s*\|.*\|\s*$/.test(lines[i])
    ) {
      buf.push(lines[i]);
      i++;
    }
    nodes.push(<p key={key}>{inline(buf.join(" "), key)}</p>);
  }
  return <>{nodes}</>;
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="my-2.5 border border-line bg-bg0/80">
      <div className="flex items-center justify-between border-b border-line bg-raise/60 px-3 py-1.5">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-faint">
          {lang || "code"}
        </span>
        <button
          onClick={copy}
          className="flex cursor-pointer items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-dim transition-colors hover:text-acc"
        >
          <span
            className={`inline-block h-1.5 w-1.5 transition-colors ${copied ? "bg-acc" : "bg-faint"}`}
          />
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-[12.5px] leading-relaxed text-accb/90">
        {code}
      </pre>
    </div>
  );
}

/** 轻量 Markdown 渲染:代码块 / 标题 / 列表 / 表格 / 引用 / 行内样式 */
export function Markdown({ text }: { text: string }) {
  const segments: { type: "code" | "text"; lang?: string; body: string }[] = [];
  const re = /```([\w+-]*)\n?([\s\S]*?)(?:```|$)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) segments.push({ type: "text", body: text.slice(last, m.index) });
    segments.push({ type: "code", lang: m[1], body: m[2].replace(/\n$/, "") });
    last = m.index + m[0].length;
  }
  if (last < text.length) segments.push({ type: "text", body: text.slice(last) });

  return (
    <div className="md text-[13.5px] text-txt">
      {segments.map((seg, i) =>
        seg.type === "code" ? (
          <CodeBlock key={i} code={seg.body} lang={seg.lang ?? ""} />
        ) : seg.body.trim() ? (
          <Fragment key={i}>
            <TextBlock text={seg.body} keyBase={`s${i}`} />
          </Fragment>
        ) : null
      )}
    </div>
  );
}
