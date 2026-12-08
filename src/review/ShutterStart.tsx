import { Link } from "react-router";
import { setSetting, useSettings, type MemoryMethod } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";
import { PixelIcon } from "@/components/PixelIcon";
import { dayKey } from "@/lib/db";
import { shutterQuota } from "./shutter";

const METHODS: {
  value: MemoryMethod;
  name: string;
  desc: string;
  icon: "cards" | "rows";
}[] = [
  {
    value: "flash",
    name: "单词闪卡",
    desc: "看单词直接想意思 · 语境核心释义置顶，按遗忘曲线安排复习",
    icon: "cards",
  },
  {
    value: "shutter",
    name: "瞬猜词尺",
    desc: "遮住释义自己往下看，会的标熟 · 一天看几遍自己定",
    icon: "rows",
  },
];

/** 记忆法二选一：两张并排的纸卡，选中的描蓝边 */
export function MethodPicker({ value, onChange }: { value: MemoryMethod; onChange: (v: MemoryMethod) => void }) {
  return (
    <div role="radiogroup" aria-label="记忆法" className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {METHODS.map((m) => {
        const on = m.value === value;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(m.value)}
            className={cn(
              "card card-press flex items-start gap-3 p-3.5 text-left transition-shadow sm:p-4",
              on ? "shadow-[inset_0_0_0_2px_var(--blue),var(--elev-1)]" : "opacity-80 hover:opacity-100",
            )}
          >
            <MethodGlyph kind={m.icon} on={on} />
            <span className="min-w-0">
              <span className={cn("block text-[15px] font-semibold", on ? "text-[var(--ink)]" : "text-[var(--ink-700)]")}>{m.name}</span>
              <span className="mt-0.5 hidden text-[12.5px] leading-snug text-[var(--ink-500)] sm:block">{m.desc}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** 小示意图：闪卡是叠起的两张卡；词尺是几行词 + 右边一条遮挡条 */
function MethodGlyph({ kind, on }: { kind: "cards" | "rows"; on: boolean }) {
  const c = on ? "var(--blue)" : "var(--ink-300)";
  return (
    <svg viewBox="0 0 40 40" className="size-9 flex-none sm:size-10" aria-hidden>
      {kind === "cards" ? (
        <>
          <rect x="9" y="6" width="22" height="28" rx="4" fill="var(--paper-200)" transform="rotate(-8 20 20)" />
          <rect x="10" y="7" width="22" height="28" rx="4" fill="#fff" stroke={c} strokeWidth="1.6" />
          <rect x="15" y="17" width="12" height="3" rx="1.5" fill={c} />
        </>
      ) : (
        <>
          {[8, 16, 24, 32].map((y, i) => (
            <g key={y}>
              <rect x="4" y={y - 2} width="13" height="3" rx="1.5" fill={i === 1 ? c : "var(--ink-300)"} />
              <rect x="21" y={y - 3} width="15" height="5" rx="2" fill={i === 1 ? "var(--mark)" : "var(--paper-300)"} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

/** 瞬猜词尺的开始卡：今天有进度就接着看，没有就开始第 1 遍 */
export function ShutterStart({ total, onStart, noSource }: { total: number; onStart: () => void; noSource: boolean }) {
  const settings = useSettings();
  const quota = shutterQuota(settings);
  const passes = settings.shutterPasses;
  const plan = settings.shutterToday?.day === dayKey() ? settings.shutterToday : null;
  const left = plan ? plan.words.filter((q) => !plan.known.includes(q.word)).length : total;
  const pass = plan?.pass ?? 0;
  const done = plan ? left === 0 || pass >= passes : total === 0;
  const select = "h-7 rounded-[7px] bg-white px-1.5 text-[13px] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-control)]";
  return (
    <div className="mt-6">
      {noSource && !plan ? (
        <Link to="/books">
          <Button variant="primary" size="lg">
            <PixelIcon name="books" size={20} accent="none" /> 先选一本词书
          </Button>
        </Link>
      ) : (
        <>
          <button type="button" onClick={onStart} className="btn btn-primary btn-lg h-14 max-w-full rounded-full px-6 text-[16px] sm:px-7 shadow-[0_6px_18px_-6px_rgba(22,119,255,0.55)]">
            {done
              ? plan && left > 0
                ? `今天 ${pass} 遍看完了 · 再看一遍`
                : "今天的词都看完了 · 加新词"
              : `${pass > 0 ? "接着看" : "开始"}第 ${pass + 1}/${passes} 遍 · ${left} 词`}
          </button>
          {plan && plan.known.length > 0 && (
            <p className="mt-3 text-[13px] text-[var(--ink-500)]">
              今天 {plan.words.length} 词，已标熟 <span className="num text-[#059669]">{plan.known.length}</span> 个
            </p>
          )}
        </>
      )}
      <p className="mt-5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-[var(--ink-500)]">
        一天看
        <select value={passes} onChange={(e) => void setSetting("shutterPasses", Number(e.target.value))} aria-label="瞬猜词尺每天看几遍" className={select}>
          {[1, 2, 3, 4, 5, 6, 8].map((n) => (
            <option key={n} value={n}>
              {n} 遍
            </option>
          ))}
        </select>
        ，每天新词
        <select
          value={settings.shutterDailyNew}
          onChange={(e) => void setSetting("shutterDailyNew", Number(e.target.value))}
          aria-label="瞬猜词尺每天新词数"
          className={select}
        >
          {[30, 45, 60, 80, 100, 150, 200].map((n) => (
            <option key={n} value={n}>
              {n} 个
            </option>
          ))}
        </select>
        {quota < settings.shutterDailyNew ? `（刚开始的 3 天先背 ${quota} 个）` : ""}。
      </p>
      <p className="mt-1.5 text-[13px] text-[var(--ink-500)]">
        会的点"熟"，下一遍就不出现；新词第一次见就标熟，以后不再出现。可以隔几个小时回来看下一遍。
      </p>
    </div>
  );
}
