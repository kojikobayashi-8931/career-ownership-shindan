import type { BreakdownItem } from "@/lib/quiz/scoring";
import { REVIEW_THRESHOLD } from "@/lib/quiz/rank";
import { cn, formatRate } from "@/lib/utils";

/** 正答率の色分け基準 */
export const GOOD_THRESHOLD = 80;

export type BarTone = "good" | "fair" | "weak";

export function toneOf(rate: number): BarTone {
  if (rate >= GOOD_THRESHOLD) return "good";
  if (rate >= REVIEW_THRESHOLD) return "fair";
  return "weak";
}

const BAR_CLASS: Record<BarTone, string> = {
  good: "bg-teal",
  fair: "bg-[#d0a35a]",
  weak: "bg-ng",
};

interface Props {
  items: BreakdownItem[];
  /** 正答率に応じて色分けする（false なら常にティール） */
  colorByRate?: boolean;
  /** 「22 / 26 問正解」を表示する */
  showCounts?: boolean;
  labelOf?: (item: BreakdownItem) => string;
  /** ラベルの前に置く飾り（干支の印など） */
  markOf?: (item: BreakdownItem) => React.ReactNode;
}

/** ラベル・正答率・横棒の一覧（年度別／カテゴリ別で共用） */
export function BreakdownBars({ items, colorByRate = false, showCounts = false, labelOf = (i) => i.label, markOf }: Props) {
  return (
    <ul className={cn(showCounts ? "space-y-6" : "space-y-5")}>
      {items.map((item) => {
        const tone = colorByRate ? toneOf(item.rate) : "good";
        const label = labelOf(item);
        return (
          <li key={item.key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-[15px] text-navy">
                {markOf?.(item)}
                {label}
                {colorByRate && tone === "weak" && (
                  <span className="ml-2 align-middle text-[11px] font-medium text-ng">要復習</span>
                )}
              </span>
              <span className="font-num shrink-0 text-[15px] font-medium text-navy">{formatRate(item.rate)}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={`${label} 正答率`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number(formatRate(item.rate))}
              aria-valuetext={`${formatRate(item.rate)}%（${item.total}問中${item.correct}問正解）`}
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#e8ecf0]"
            >
              <div
                className={cn("h-full rounded-full transition-[width] duration-700 ease-out", BAR_CLASS[tone])}
                style={{ width: `${Math.min(100, Math.max(0, item.rate))}%` }}
              />
            </div>
            {showCounts && (
              <p className="font-num mt-2 text-sm text-muted">
                {item.correct} / {item.total} 問正解
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** 色分けの凡例（色だけに頼らないよう範囲を文字で併記） */
export function BarLegend() {
  const rows: { tone: BarTone; label: string }[] = [
    { tone: "good", label: `${GOOD_THRESHOLD}%以上` },
    { tone: "fair", label: `${REVIEW_THRESHOLD}〜${GOOD_THRESHOLD - 1}%` },
    { tone: "weak", label: `${REVIEW_THRESHOLD}%未満（要復習）` },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="色の凡例">
      {rows.map((r) => (
        <li key={r.tone} className="flex items-center gap-1.5">
          <span aria-hidden className={cn("h-2 w-4 rounded-full", BAR_CLASS[r.tone])} />
          {r.label}
        </li>
      ))}
    </ul>
  );
}
