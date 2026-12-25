import { createContext, useSyncExternalStore, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { agentHeaders, streamChat, thinkingEnabled, useAgentState, type ToolCall } from "@/lib/agent";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { sentenceKey } from "@/lib/trans";
import { PaperLinkCtx } from "./paperLink";
import { AgentVisual } from "./AgentVisuals";
import type { Paper, PdfWordsPage } from "@/lib/papers";

type Word = [string, number, number, number, number];
export type Paragraph = Word[];
type Pair = [string, number[]];

const action = "rounded-lg px-3 py-2 text-sm font-medium text-[var(--blue)] hover:bg-blue-50 disabled:opacity-40";


function splitLines(paragraphs: string[]) {
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    // A. / 11. 等题号和选项标记留在原句里。
    const parts = paragraph.trim().split(/(?<=[.!?])\s+(?=[“"‘(A-Z])/);
    for (let i = 0; i < parts.length; i++) {
      let line = parts[i];
      while (i + 1 < parts.length && /(?:^|\s)(?:\d+|[A-Z]|Mr|Mrs|Ms|Dr|Prof|e\.g|i\.e)\.$/.test(line)) {
        line += " " + parts[++i];
      }
      if (line.trim()) lines.push(line.trim());
    }
  }
  return lines;
}

async function requestRows(paper: string, lines: string[], generate: boolean) {
  const r = await fetch("/api/agent/reading", {
    method: "POST", headers: agentHeaders(true), body: JSON.stringify({ paper, lines, generate }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "无法加载译文");
  return data.rows as (Pair[] | null)[];
}

// 其他原卷沿用词框，按行间距和段首缩进分段。
export function paragraphBoxes(page: PdfWordsPage): Paragraph[] {
  const groups: Paragraph[] = [];
  const margin = Math.min(...page.w.map(w => w[1]));
  let prev: Word | undefined;
  for (const [text, x, y, right, bottom] of page.w) {
    const word: Word = [text, x, y, right, bottom];
    if (!prev || (y > prev[2] + 5 && (y - prev[4] > 6 || x > margin + 12 || prev[3] < page.width * .7))) {
      groups.push([]);
    }
    groups.at(-1)!.push(word);
    prev = word;
  }
  return groups;
}

export function cuts(groups: Paragraph[], top: number, bottom: number) {
  return groups.flatMap((words, i) => {
    const end = Math.max(...words.map(w => w[4]));
    const next = groups[i + 1];
    const y = next ? (end + Math.min(...next.map(w => w[2]))) / 2 : end + 2;
    if (y <= top || y >= bottom || words.length < 4 || words[0][2] < top) return [];
    return [{ words, y }];
  });
}

const keyOf = (line: string) => line.toLowerCase().replace(/[^a-z0-9]/g, "");

function treeSentence(call: ToolCall) {
  if (call.name !== "show_sentence_map") return "";
  try {
    const data = JSON.parse(call.args);
    return typeof data.sentence === "string" && Array.isArray(data.parts) && data.parts.some((p: {text?: string}) => p?.text)
      ? keyOf(data.sentence) : "";
  } catch {
    return "";
  }
}

type Selection = { rows: (Pair[] | null)[]; active: number[]; focus: number[] };

// 各页保留 PDF 坐标，跨页的段落共享一份译文和选中范围。
function passageState(lines: string[]) {
  let value: Selection = { rows: [], active: [], focus: [] };
  const listeners = new Set<() => void>();
  return {
    lines,
    get: () => value,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    update(patch: Partial<Selection>) {
      value = { ...value, ...patch };
      listeners.forEach(notify => notify());
    },
  };
}

type Passage = { state: ReturnType<typeof passageState>; prefix: number; last: boolean; group: number };
const ReadingContext = createContext<{
  passages: Map<Paragraph, Passage>;
  trees: Map<string, ToolCall>;
  paper: Paper;
} | null>(null);

export function pageJoins(pages: Paragraph[][] | undefined, first: number, last: number) {
  const joins = new Set<number>();
  if (!pages) return joins;
  for (let n = first; n < last; n++) {
    const prev = pages[n - 1]?.at(-1);
    const next = pages[n]?.[0];
    if (!prev || !next || prev.length < 4 || next.length < 4) continue;
    const tail = prev.at(-1)![0];
    if (!/[.!?。？！:]["”’)]?$/.test(tail) && /^[a-z]/.test(next[0][0])) joins.add(n);
  }
  return joins;
}

function passagesOf(pages: Paragraph[][], joins: Set<number>) {
  const result = new Map<Paragraph, Passage>();
  const parts: Paragraph[] = [];
  pages.forEach((page, i) => {
    for (const words of page) {
      parts.push(words);
      if (words === page.at(-1) && joins.has(i + 1)) continue;
      const state = passageState(splitLines([parts.flat().map(w => w[0]).join(" ")]));
      const group = result.size;
      let prefix = 0;
      for (const part of parts) {
        result.set(part, { state, prefix, last: part === words, group });
        prefix += part.length;
      }
      parts.length = 0;
    }
  });
  return result;
}

export function ReadingProvider({ pages, joins, paper, children }: {
  pages?: Paragraph[][]; joins: Set<number>; paper: Paper; children: ReactNode;
}) {
  const passages = useMemo(() => passagesOf(pages ?? [], joins), [pages, joins]);
  const trees = useLiveQuery(async () => {
    const index = new Map<string, ToolCall>();
    if (pages) {
      await db.chats.orderBy("updatedAt").each(chat => {
        for (const msg of chat.messages) for (const call of msg.calls ?? []) {
          const key = treeSentence(call);
          if (key) index.set(key, call);
        }
      });
    }
    return index;
  }, [!!pages]);
  return <ReadingContext.Provider value={{ paper, passages, trees: trees ?? new Map() }}>{children}</ReadingContext.Provider>;
}

function Grammar({ lines, onLocate }: { lines: string[]; onLocate: (i: number, text?: string) => boolean }) {
  const { paper, trees } = useContext(ReadingContext)!;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sentence = lines[selected];
  const tree = trees.get(keyOf(sentence));
  const available = lines.findIndex(s => trees.has(keyOf(s)));

  async function analyze() {
    setBusy(true);
    setError("");
    try {
      const ctx = { paper: paper.title, sentence, scenario: "sentence" as const };
      const prompt = "请只调用 show_sentence_map 拆解这句的语法树，保留完整英文原句，标出主干、修饰关系并给出中文顺译。";
      const result = await streamChat([{ role: "user", content: prompt }], ctx, () => {}, undefined,
        true, undefined, thinkingEnabled() ? new Map() : undefined);
      const call = result.calls.find(c => treeSentence(c) === keyOf(sentence));
      if (!call) throw new Error("未收到这句的语法树，请重试");
      await db.chats.put({
        id: `reading:${paper.id}:${sentenceKey(sentence)}`, ctx, updatedAt: Date.now(),
        messages: [{ role: "user", content: prompt }, { role: "assistant", content: result.text, calls: [call] }],
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className={action} aria-expanded={open} onClick={() => {
      if (!open) {
        const i = available >= 0 ? available : selected;
        setSelected(i);
        onLocate(i);
      } else onLocate(-1);
      setOpen(!open);
    }}>{open ? "收起语法树" : available >= 0 ? "查看语法树" : "语法树"}</button>
    {open && <div className="my-2 space-y-2">
      <div className="flex flex-wrap gap-1">
        {lines.map((line, i) => <button key={i} disabled={busy} aria-pressed={selected === i}
          className="rounded-md px-2.5 py-1.5 text-sm aria-pressed:bg-blue-100 aria-pressed:text-blue-800"
          onClick={() => { setSelected(i); setError(""); onLocate(i); }}>
          第 {i + 1} 句{trees.has(keyOf(line)) && " ✓"}
        </button>)}
      </div>
      <p className="font-serif text-base leading-relaxed" lang="en">{sentence}</p>
      {tree ? <PaperLinkCtx.Provider value={{ locate: text => onLocate(selected, text), question: () => false }}>
        <AgentVisual key={tree.id} call={tree} paper={paper} />
      </PaperLinkCtx.Provider> :
        <button className={action} disabled={busy} onClick={() => void analyze()}>{busy ? "正在分析…" : "AI 分析这句"}</button>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>}
  </>;
}

type Props = {
  paper: string;
  words: Paragraph;
  scale: number;
  start: number;
  children: ReactNode;
};

export function InlineParagraph({ paper, words, scale, start, children }: Props) {
  const state = useAgentState();
  const anchor = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { state: shared, prefix, last, group } = useContext(ReadingContext)!.passages.get(words)!;
  const { lines, update } = shared;
  const { rows, active, focus } = useSyncExternalStore(shared.subscribe, shared.get);
  function locate(i: number, text?: string) {
    if (i < 0) {
      update({ focus: [] });
      return true;
    }
    const wordsBefore = lines.slice(0, i).reduce((n, line) => n + line.split(/\s+/).length, 0);
    const tokens = lines[i].split(/\s+/).map(keyOf);
    // 按完整词匹配，避免把 is 定位到 His。
    const phrase = (text || lines[i]).split(/\s+/).map(keyOf).filter(Boolean).join(" ");
    const joined = " " + tokens.join(" ") + " ";
    const pos = joined.indexOf(" " + phrase + " ");
    if (!phrase || pos < 0) return false;
    const first = joined.slice(0, pos).split(" ").length - 1 + wordsBefore;
    const ids = phrase.split(" ").map((_, k) => first + k);
    if (!ids.length) return false;
    update({ focus: ids });
    if (text) requestAnimationFrame(() => {
      document.querySelector(`[data-reading-group="${group}"] [data-grammar-focus]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    return true;
  }
  useEffect(() => {
    if (!last || state !== "on") return;
    let live = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      requestRows(paper, lines, false).then(data => { if (live) update({ rows: data }); },
        e => { if (live) setError(e.message); });
    }, { rootMargin: "600px" });
    observer.observe(anchor.current!);
    return () => { live = false; observer.disconnect(); };
  }, [state, lines, paper, last, update]);

  async function translate() {
    setBusy(true);
    setError("");
    try {
      const data = await requestRows(paper, lines, true);
      if (!data.some(Boolean)) throw new Error("未收到可用译文，请重试");
      update({ rows: data });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  let offset = 0;
  const pairs = rows.flatMap((row, i) => {
    const result = (row ?? []).map(([zh, ids]) => ({ zh, ids: ids.map(id => offset + id - 1) }));
    offset += lines[i].split(/\s+/).length;
    return result;
  });
  const indexes = new Set(pairs.flatMap(p => p.ids));
  const complete = rows.length && rows.every(Boolean) && indexes.size === offset;
  const left = Math.min(96, ...words.map(w => w[1])) * scale;
  return <>
    <div data-reading-group={group} className="relative">
      {children}
      {focus.length > 0 && words.map(([, x, y, right, bottom], i) => focus.includes(prefix + i) &&
        <span key={i} data-grammar-focus className="pointer-events-none absolute z-[3] bg-sky-200/70 mix-blend-multiply"
          style={{ left: x * scale, top: (y - start) * scale, width: (right - x) * scale, height: (bottom - y) * scale }} />)}
      {pairs.length ? words.map(([word, x, y, right, bottom], i) => indexes.has(prefix + i) && (
        <button key={i} type="button" aria-label={word} aria-pressed={active.includes(prefix + i)}
          className="absolute z-[5] rounded-sm mix-blend-multiply hover:bg-amber-100 aria-pressed:bg-amber-300"
          style={{ left: x * scale, top: (y - start) * scale, width: (right - x) * scale, height: (bottom - y) * scale }}
          onClick={() => update({ active: pairs.filter(p => p.ids.includes(prefix + i)).flatMap(p => p.ids) })} />
      )) : null}
    </div>
    {last && <div ref={anchor} data-paragraph-translation className="relative py-1.5 text-[var(--ink-700)]" style={{ marginInline: left }}>
      {error && <span role="alert" className="text-red-700">{error}</span>}
      {pairs.length > 0 && <p lang="zh"
        className="my-1 border-l-[3px] border-[#93b9d8] bg-[#f1f6fa] px-3 py-2 font-sans leading-[1.8] text-[#36566e]"
        style={{ fontSize: Math.max(13, Math.min(18, scale * 8.4)) }}>
        {pairs.map(({ zh, ids }, k) => ids.length > 0
          ? <button type="button" key={k} aria-pressed={ids.some(id => active.includes(id))}
              className="max-w-full rounded-sm text-left hover:bg-amber-100 aria-pressed:bg-amber-300"
              onClick={() => update({ active: ids })}>{zh}</button>
          : <span key={k}>{zh}</span>)}
      </p>}
      {state === "locked" ? <a className={action} href="/ask">激活 AI 助教</a> : <>
        {!complete && <button type="button" className={action} disabled={busy || (!rows.length && !error)}
          onClick={() => void translate()}>{busy ? "翻译中…" : state === "off" ? "AI 助教未启用" :
            pairs.length ? "重试未对齐的句子" : "AI 翻译本段"}</button>}
        {state === "on" && <Grammar lines={lines} onLocate={locate} />}
      </>}
    </div>}
  </>;
}
