import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowsClockwise,
  Check,
  Shuffle,
} from "@phosphor-icons/react";
import { db, type CardRow } from "@/lib/db";
import { getEntry, phonetic, shortTranslation, type DictEntry } from "@/lib/dict";
import type { QueueItem } from "@/lib/learning";
import { useSettings } from "@/lib/settings";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { Button, LoadingBlock, Segmented } from "@/components/ui";
import { Stamp } from "@/components/paper-ui";
import {
  loadShutterDay,
  moreShutterWords,
  rateKnown,
  rateUnknown,
  saveShutterDay,
  shuffleAvoid,
  undoRate,
  type ShutterDay,
} from "./shutter";
import { getExamExample, type ExamExample } from "@/lib/wordQuiz";
import { getRoots, type RootInfo } from "@/lib/roots";
import { HighlightSentence } from "@/components/HighlightSentence";

type Hide = "zh" | "en" | "none";
const HIDES: { value: Hide; label: string }[] = [
  { value: "zh", label: "遮释义" },
  { value: "en", label: "遮单词" },
  { value: "none", label: "对照" },
];

interface WordInfo {
  entry: DictEntry | null;
  meaning: string;
  ph: string;
  example: ExamExample | null;
  roots: RootInfo | null;
}

const chunk = <T,>(a: T[], n: number) =>
  Array.from({ length: Math.ceil(a.length / n) }, (_, i) =>
    a.slice(i * n, i * n + n),
  );

const MORE = 20;

function cleanBrief(e: DictEntry | null | undefined, own?: string): string {
  if (own?.trim()) return own.trim();
  if (!e) return "…";
  return shortTranslation(e, 2)
    .replace(/\[[^\]]+\]/g, "")
    .replace(/[（(][^）)]{5,}[）)]/g, "")
    .replace(/\s+/g, " ")
    .split(/[；;\n]\s*/)
    .map((seg) => {
      const m = seg.trim().match(/^([a-z]+\.\s*)(.+)$/i);
      const prefix = m ? m[1] : "";
      const body = m ? m[2] : seg.trim();
      const topSenses = body
        .split(/[,，、]\s*/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 3)
        .join("，");
      return topSenses ? `${prefix}${topSenses}` : "";
    })
    .filter(Boolean)
    .slice(0, 2)
    .join("；");
}

async function loadInfos(items: QueueItem[]): Promise<Map<string, WordInfo>> {
  const words = items.map((i) => i.word);
  const own = await db.vocab.bulkGet(words);
  const all = await Promise.all(
    words.map(async (w, i) => {
      const [entry, example, roots] = await Promise.all([
        getEntry(w).catch(() => undefined),
        getExamExample(w).catch(() => null),
        getRoots(w).catch(() => null),
      ]);
      return [
        w,
        {
          entry: entry ?? null,
          meaning: cleanBrief(entry ?? null, own[i]?.meaning) || "…",
          ph: (entry ? phonetic(entry) : "") ?? "",
          example,
          roots,
        },
      ] as const;
    }),
  );
  return new Map(all);
}

/**
 * 瞬猜词尺：今天的词一张单子自己往下看，不分组、不用全会才往下走。
 * - 遮住中文，想核对就点词尺条掀开；会的点右边"熟"，这一遍里变灰，下一遍不再出现
 * - 看完点"这遍看完"：一天看几遍在开始页设置，可以隔几个小时回来接着看下一遍
 * - 第一遍的结果记进 FSRS：标熟=认识（新词第一次见就熟，以后不再出现），没标熟=不认识
 */
export function ShutterSession({ onExit }: { onExit: () => void }) {
  const settings = useSettings();
  const passes = settings.shutterPasses;
  const [plan, setPlan] = useState<ShutterDay | null>(null);
  const [infos, setInfos] = useState<Map<string, WordInfo>>(new Map());
  const [hide, setHide] = useState<Hide>("zh");
  const [peeked, setPeeked] = useState<Set<string>>(new Set());
  const [justKnown, setJustKnown] = useState<Set<string>>(new Set());
  const [overtime, setOvertime] = useState(false);
  const prevCards = useRef(new Map<string, CardRow | null>());
  const busy = useRef(false);

  const loadAll = useCallback(async (items: QueueItem[]) => {
    const parts = chunk(items, 30);
    for (const part of parts) {
      const m = await loadInfos(part);
      setInfos((prev) => new Map([...prev, ...m]));
    }
  }, []);

  useEffect(() => {
    void loadShutterDay().then(async (d) => {
      const rest = d.words.filter((w) => !d.known.includes(w.word));
      const first = await loadInfos(rest.slice(0, 30));
      setInfos(first);
      setPlan(d);
      void loadAll(rest.slice(30));
    });
  }, [loadAll]);

  useEffect(() => {
    setPeeked(new Set());
  }, [hide]);

  const update = (d: ShutterDay) => {
    setPlan(d);
    void saveShutterDay(d);
  };

  const togglePeek = (w: string) => {
    setPeeked((prev) => {
      const next = new Set(prev);
      if (next.has(w)) next.delete(w);
      else next.add(w);
      return next;
    });
  };

  const toggleKnown = async (item: QueueItem) => {
    if (!plan || busy.current) return;
    busy.current = true;
    try {
      const w = item.word;
      if (plan.known.includes(w)) {
        // 这一遍里点错了，撤回：第一遍记进 FSRS 的也放回原样
        if (prevCards.current.has(w)) {
          await undoRate(w, prevCards.current.get(w) ?? null);
          prevCards.current.delete(w);
          update({ ...plan, known: plan.known.filter((x) => x !== w), rated: plan.rated.filter((x) => x !== w) });
        } else {
          update({ ...plan, known: plan.known.filter((x) => x !== w) });
        }
        setJustKnown((s) => {
          const n = new Set(s);
          n.delete(w);
          return n;
        });
        return;
      }
      let rated = plan.rated;
      if (plan.pass === 0 && !rated.includes(w)) {
        prevCards.current.set(w, await rateKnown(item));
        rated = [...rated, w];
      }
      update({ ...plan, known: [...plan.known, w], rated });
      setJustKnown((s) => new Set(s).add(w));
    } finally {
      busy.current = false;
    }
  };

  const finishPass = async () => {
    if (!plan || busy.current) return;
    busy.current = true;
    try {
      let rated = plan.rated;
      if (plan.pass === 0) {
        const left = plan.words.filter((q) => !plan.known.includes(q.word) && !rated.includes(q.word));
        await Promise.all(left.map((q) => rateUnknown(q, peeked.has(q.word))));
        rated = [...rated, ...left.map((q) => q.word)];
      }
      const rest = plan.words.filter((q) => !plan.known.includes(q.word));
      const done = plan.words.filter((q) => plan.known.includes(q.word));
      const order = rest.length >= 3 ? shuffleAvoid(rest, rest.slice(-2)) : rest;
      update({ ...plan, pass: plan.pass + 1, rated, words: [...order, ...done] });
      prevCards.current.clear();
      setOvertime(false);
      setJustKnown(new Set());
      setPeeked(new Set());
      if (hide === "none") setHide("zh");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      busy.current = false;
    }
  };

  const addMore = async () => {
    if (!plan) return;
    const more = await moreShutterWords(plan, MORE);
    if (!more.length) return;
    await loadAll(more);
    // 新加的词要从第一遍算起，所以今天的遍数从头数
    update({ ...plan, pass: 0, words: [...more, ...plan.words.filter((q) => !plan.known.includes(q.word) && !plan.rated.includes(q.word)), ...plan.words.filter((q) => plan.known.includes(q.word) || plan.rated.includes(q.word))] });
    setOvertime(false);
    setJustKnown(new Set());
  };

  if (!plan) return <LoadingBlock text="正在准备瞬猜词尺…" />;

  const rows = plan.words.filter((q) => !plan.known.includes(q.word) || justKnown.has(q.word));
  const left = plan.words.filter((q) => !plan.known.includes(q.word)).length;
  const finished = plan.words.length === 0 || (left === 0 && justKnown.size === 0) || (plan.pass >= passes && !overtime);

  if (finished) {
    return (
      <div className="card card-raised mx-auto mt-8 max-w-md p-8 text-center">
        <Stamp size="lg" double animate id="shutter-done">
          {left === 0 ? "全部标熟" : "今日看完"}
        </Stamp>
        <h2 className="t-h2 mt-4">{left === 0 ? "今天的词都标熟了" : `今天 ${plan.pass} 遍看完了`}</h2>
        <p className="mt-2 text-[14px] text-[var(--ink-500)]">
          共 {plan.words.length} 词，标熟 {plan.known.length} 个
          {left > 0 ? `，还有 ${left} 个没标熟，明天按遗忘曲线再排进来` : ""}。
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button className="flex-1" onClick={onExit}>
            返回单词秘境
          </Button>
          {left > 0 ? (
            <Button variant="primary" className="flex-1" onClick={() => setOvertime(true)}>
              <ArrowsClockwise className="size-4" /> 再看一遍（{left} 词）
            </Button>
          ) : (
            <Button variant="primary" className="flex-1" onClick={() => void addMore()}>
              <ArrowsClockwise className="size-4" /> 再加 {MORE} 个新词
            </Button>
          )}
        </div>
        {left > 0 && (
          <button type="button" onClick={() => void addMore()} className="mt-3 text-[13px] text-[var(--blue)]">
            再加 {MORE} 个新词
          </button>
        )}
      </div>
    );
  }

  const passNo = plan.pass + 1;

  return (
    <div className="mx-auto max-w-2xl pb-20">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            aria-label="退出"
            className="grid size-9 place-items-center rounded-[10px] bg-white text-[var(--ink-700)] shadow-[var(--elev-1)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="size-4" />
          </button>
          <span className="num rounded-[10px] bg-white px-3 py-1.5 text-[13px] font-semibold text-[var(--ink)] shadow-[var(--elev-1)]">
            第 {passNo}/{Math.max(passes, passNo)} 遍
          </span>
          {plan.known.length > 0 && (
            <span className="num rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[12px] font-semibold text-[#059669]">
              已熟 {plan.known.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Segmented label="词尺" value={hide} options={HIDES} onChange={(v) => setHide(v as Hide)} />
          <button
            type="button"
            onClick={() => {
              const rest = plan.words.filter((q) => !plan.known.includes(q.word));
              const done = plan.words.filter((q) => plan.known.includes(q.word));
              update({ ...plan, words: [...shuffleAvoid(rest, []), ...done] });
              setPeeked(new Set());
            }}
            aria-label="打乱顺序"
            title="打乱顺序"
            className="grid size-9 place-items-center rounded-[10px] bg-white text-[var(--ink-700)] shadow-[var(--elev-1)] transition-transform active:scale-95 hover:text-[var(--ink)]"
          >
            <Shuffle className="size-4" />
          </button>
        </div>
      </div>

      <div className="shutter-in overflow-hidden rounded-[18px] bg-white shadow-[var(--elev-1)]">
        <ul className="divide-y divide-[#f1f5f9]">
          {rows.map((item) => {
            const w = item.word;
            const info = infos.get(w);
            const mean = info?.meaning ?? "…";
            const ph = info?.ph ?? "";
            const isKnown = justKnown.has(w);
            const isPeeked = peeked.has(w) || isKnown;
            const enCovered = hide === "en" && !isPeeked;
            const zhCovered = hide === "zh" && !isPeeked;
            const stripWidthPct = Math.min(96, Math.max(38, mean.length * 6.5));
            const rootParts = info?.roots?.m ?? [];
            const showAnchor = peeked.has(w) && !isKnown;

            return (
              <li key={w} className={cn("px-4 py-2 transition-colors sm:px-5", isKnown ? "bg-[#f0fdf4]/70 opacity-55" : "hover:bg-[#f8fafc]")}>
                <div className="grid min-h-[44px] grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_44px] items-center gap-3">
                  {enCovered ? (
                    <button
                      type="button"
                      onClick={() => togglePeek(w)}
                      aria-label="掀开看单词"
                      style={{ width: `${Math.min(88, Math.max(36, w.length * 8.5))}%` }}
                      className="yz-ruler-strip h-7 rounded-[8px]"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        speak(w);
                        if (hide === "en") togglePeek(w);
                      }}
                      className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-left"
                    >
                      <span className={cn("font-serif text-[19px] font-semibold tracking-[-0.01em] text-[#0f172a]", isKnown && "line-through decoration-[#10b981]/60")}>
                        {info?.entry?.w ?? w}
                      </span>
                      {ph && <span className="hidden font-mono text-[12px] text-[#94a3b8] sm:inline">{ph}</span>}
                    </button>
                  )}

                  {zhCovered ? (
                    <button
                      type="button"
                      onClick={() => togglePeek(w)}
                      aria-label="掀开看释义"
                      style={{ width: `${stripWidthPct}%` }}
                      className="yz-ruler-strip h-7 rounded-[8px]"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => hide === "zh" && !isKnown && togglePeek(w)}
                      className={cn("truncate text-left text-[14.5px] text-[#334155]", hide === "zh" && "cursor-pointer hover:text-[#0f172a]")}
                    >
                      {mean}
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label={isKnown ? "取消标熟" : "标熟"}
                    aria-pressed={isKnown}
                    onClick={() => void toggleKnown(item)}
                    className={cn(
                      "grid h-8 w-11 place-items-center rounded-full text-[13px] font-semibold transition-transform active:scale-90",
                      isKnown
                        ? "bg-gradient-to-b from-[#10b981] to-[#059669] text-white shadow-[0_2px_0_#047857]"
                        : "text-[#64748b] shadow-[inset_0_0_0_1px_#cbd5e1] hover:text-[#059669] hover:shadow-[inset_0_0_0_1px_#34d399]",
                    )}
                  >
                    {isKnown ? <Check className="size-4" weight="bold" /> : "熟"}
                  </button>
                </div>

                {showAnchor && (rootParts.length > 0 || info?.example) && (
                  <div className="mt-1.5 mb-1 space-y-1 rounded-[10px] bg-[#f8fafc] px-3 py-2 text-[12.5px] text-[#475569] ring-1 ring-[#e2e8f0]">
                    {rootParts.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#e0f2fe] px-1.5 py-0.5 text-[11px] font-semibold text-[#0284c7]">拆根</span>
                        {rootParts.map((p, idx2) => (
                          <span key={idx2}>
                            {idx2 > 0 && <span className="mx-1 text-[#94a3b8]">+</span>}
                            <strong className="font-serif text-[#0f172a]">{p[0]}</strong>
                            <span className="ml-0.5 text-[#64748b]">({p[1]})</span>
                          </span>
                        ))}
                      </div>
                    )}
                    {info?.example && !enCovered && (
                      <div className="leading-relaxed">
                        <HighlightSentence sentence={info.example.s} word={info.example.f || w} className="font-serif text-[13px] text-[#1e293b]" />
                        {info.example.z && <span className="ml-1.5 text-[12px] text-[#64748b]">{info.example.z}</span>}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="pointer-events-none sticky bottom-5 z-30 mt-4 flex justify-center px-4">
        <div className="pointer-events-auto inline-flex items-center gap-3 rounded-full bg-white/90 py-1.5 pr-1.5 pl-4 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22),0_0_0_1px_rgba(15,23,42,0.08)] backdrop-blur-xl">
          <span className="text-[13px] font-medium text-[#475569]">
            剩 <strong className="num text-[#0f172a]">{left}</strong> 词没标熟
          </span>
          <button
            type="button"
            onClick={() => void finishPass()}
            className="yz-keycap inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-b from-[#3b82f6] to-[#2563eb] px-4 text-[13px] font-semibold text-white shadow-[0_2px_0_#1d4ed8]"
          >
            <span>这遍看完</span>
            <ArrowRight className="size-3.5" weight="bold" />
          </button>
        </div>
      </div>
    </div>
  );
}
