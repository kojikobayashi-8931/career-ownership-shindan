import { Check, CircleMinus, ExternalLink, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Question, ChoiceKey } from "@/lib/types";
import type { Verdict } from "@/lib/quiz/scoring";
import { LAW_STATUS_LABEL, LAW_STATUS_VARIANT } from "@/lib/quiz/labels";
import { cn } from "@/lib/utils";

interface Props {
  question: Question;
  /** 受験時の表示番号 */
  displayNumber: number;
  yearLabel: string;
  userAnswer?: ChoiceKey;
  verdict: Verdict;
}

const VERDICT = {
  correct: { label: "正解", icon: Check, cls: "bg-ok-50 text-ok border-ok-100" },
  incorrect: { label: "不正解", icon: X, cls: "bg-ng-50 text-ng border-ng-100" },
  unanswered: { label: "未回答", icon: CircleMinus, cls: "bg-surface text-muted border-line" },
} as const;

/** 1問分の解答・解説 */
export function ExplanationCard({ question, displayNumber, yearLabel, userAnswer, verdict }: Props) {
  const v = VERDICT[verdict];
  const VIcon = v.icon;
  return (
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white" aria-labelledby={`${question.id}-title`}>
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3 sm:px-6">
        <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold", v.cls)}>
          <VIcon className="size-3.5" strokeWidth={3} aria-hidden />
          {v.label}
        </span>
        <span className="font-num text-sm font-semibold text-navy">Q{displayNumber}</span>
        <Badge variant="teal">{yearLabel}</Badge>
        <Badge variant="outline">{question.category}</Badge>
        <Badge variant={LAW_STATUS_VARIANT[question.lawStatus]} className="ml-auto">
          {LAW_STATUS_LABEL[question.lawStatus]}
        </Badge>
      </header>

      <div className="px-5 py-5 sm:px-6">
        <h3 id={`${question.id}-title`} className="text-[15px] font-bold leading-relaxed sm:text-base">
          {question.question}
        </h3>

        <ul className="mt-4 space-y-2" aria-label="選択肢">
          {question.choices.map((c) => {
            const isCorrect = c.key === question.answer;
            const isMine = c.key === userAnswer;
            return (
              <li
                key={c.key}
                className={cn(
                  "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-sm leading-relaxed",
                  isCorrect ? "border-ok/40 bg-ok-50" : isMine ? "border-ng/40 bg-ng-50" : "border-line",
                )}
              >
                <span
                  className={cn(
                    "font-num grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                    isCorrect ? "bg-ok text-white" : isMine ? "bg-ng text-white" : "border border-line text-muted",
                  )}
                  aria-hidden
                >
                  {isCorrect ? <Check className="size-3.5" strokeWidth={3} /> : isMine ? <X className="size-3.5" strokeWidth={3} /> : c.key}
                </span>
                <span className="flex-1">
                  <span className="sr-only">{c.key}. </span>
                  {c.text}
                  {(isCorrect || isMine) && (
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {isCorrect && <span className="text-xs font-semibold text-ok">正しい回答</span>}
                      {isMine && <span className={cn("text-xs font-semibold", isCorrect ? "text-ok" : "text-ng")}>あなたの回答</span>}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-surface px-3 py-2">
            <dt className="text-xs text-muted">あなたの回答</dt>
            <dd className="font-num mt-0.5 font-semibold text-navy">{userAnswer ?? "未回答"}</dd>
          </div>
          <div className="rounded-lg bg-surface px-3 py-2">
            <dt className="text-xs text-muted">正しい回答</dt>
            <dd className="font-num mt-0.5 font-semibold text-ok">{question.answer}</dd>
          </div>
        </dl>

        <section className="mt-5">
          <h4 className="text-xs font-bold tracking-wide text-navy">解説</h4>
          <p className="mt-1.5 text-sm leading-[1.85]">{question.explanation}</p>
        </section>

        <section className="mt-5">
          <h4 className="text-xs font-bold tracking-wide text-navy">根拠資料</h4>
          <ul className="mt-1.5 space-y-2.5">
            {question.sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.page ? `${s.url}#page=${s.page}` : s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1.5 text-sm text-teal underline-offset-4 hover:underline"
                >
                  <ExternalLink className="mt-[3px] size-3.5 shrink-0" aria-hidden />
                  <span>
                    {s.supplementary && <span className="mr-1 text-muted">補足：</span>}
                    {s.title}
                    {s.note && <span className="text-muted">（{s.note}）</span>}
                    <span className="sr-only">（外部サイト・新しいタブで開きます）</span>
                  </span>
                </a>
                {(s.page || s.locator) && (
                  <p className="mt-0.5 pl-5 text-[13px] leading-relaxed text-ink">
                    <span className="font-medium text-navy">参照箇所：</span>
                    {s.page && <>PDFの{s.page}ページ目{s.locator && "　"}</>}
                    {s.locator}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
