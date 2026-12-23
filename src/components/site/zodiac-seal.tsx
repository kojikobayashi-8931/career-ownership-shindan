import type { YearGroup, Zodiac } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONE: Record<Zodiac["tone"], string> = { navy: "bg-navy", teal: "bg-teal" };

/** 年度の干支を一文字で示す印。大きさは文字サイズ（text-*）で指定する */
export function ZodiacSeal({ zodiac, className }: { zodiac: Zodiac; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "font-seal inline-grid size-[1.3em] shrink-0 select-none place-items-center rounded-[0.2em] font-bold leading-none text-white",
        TONE[zodiac.tone],
        className,
      )}
    >
      {/* 明朝体は字面が下に寄るため、見た目の中央に合わせる */}
      <span className="-translate-y-[0.08em]">{zodiac.char}</span>
    </span>
  );
}

/** 複数年度の印を並べる（干支が設定されていない年度は表示しない） */
export function ZodiacSeals({ groups, className }: { groups: YearGroup[]; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 gap-[0.25em]", className)}>
      {groups.map((g) => g.zodiac && <ZodiacSeal key={g.id} zodiac={g.zodiac} />)}
    </span>
  );
}
