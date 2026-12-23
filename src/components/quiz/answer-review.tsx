"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, ArrowLeft, Bookmark, ChevronRight, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, LoadingState } from "./empty-state";
import { getQuestion, useQuizSession } from "@/hooks/use-quiz";
import { getModeTitle } from "@/lib/quiz/modes";
import { cn } from "@/lib/utils";

type Tab = "all" | "unanswered" | "answered";

export function AnswerReview() {
  const router = useRouter();
  const quiz = useQuizSession();
  const { session, ready, edition, answeredCount } = quiz;
  const [tab, setTab] = useState<Tab>("all");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!ready || submitting) return <LoadingState />;
  if (!session) {
    return (
      <main id="main" className="flex-1">
        <EmptyState title="受験中のテストはありません" body="受験モードを選択してテストを開始してください。" />
      </main>
    );
  }

  const total = session.questionIds.length;
  const unanswered = total - answeredCount;
  const flaggedCount = session.flagged.length;

  const rows = session.questionIds
    .map((id, i) => ({ id, i, q: getQuestion(id), answer: session.answers[id], flagged: session.flagged.includes(id) }))
    .filter((r) => (tab === "all" ? true : tab === "answered" ? !!r.answer : !r.answer));

  function jump(i: number) {
    quiz.goTo(i);
    router.push("/test");
  }

  function submit() {
    setSubmitting(true);
    quiz.submit();
    router.push("/result");
  }

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "すべて", count: total },
    { id: "unanswered", label: "未回答", count: unanswered },
    { id: "answered", label: "回答済み", count: answeredCount },
  ];

  return (
    <>
      <main id="main" className="flex-1">
        <div className="mx-auto max-w-3xl px-4 pb-36 pt-8 sm:px-6 sm:pt-12">
          <p className="text-xs text-muted">{getModeTitle(edition, session.mode)}</p>
          <h1 className="mt-1 text-2xl font-bold">回答確認</h1>
          <p className="mt-2 text-sm leading-relaxed">
            提出前に回答状況を確認できます。設問を選ぶと回答画面に戻り、回答を修正できます。提出後、会社名・会社のメールアドレス・氏名を入力すると結果が表示されます。
          </p>

          <dl className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            <Stat label="回答済み" value={answeredCount} total={total} />
            <Stat label="未回答" value={unanswered} total={total} tone={unanswered > 0 ? "warn" : undefined} />
            <Stat label="あとで回答" value={flaggedCount} />
          </dl>

          <div role="tablist" aria-label="表示する設問" className="mt-8 flex gap-1 rounded-lg bg-surface p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md text-sm transition-colors",
                  tab === t.id ? "bg-white font-medium text-navy shadow-sm" : "text-muted hover:text-navy",
                )}
              >
                {t.label}
                <span className="font-num text-xs">{t.count}</span>
              </button>
            ))}
          </div>

          <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
            {rows.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted">該当する設問はありません</li>}
            {rows.map(({ id, i, q, answer, flagged }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface sm:gap-4"
                >
                  <span className="font-num w-8 shrink-0 text-sm font-semibold text-navy">Q{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm leading-relaxed text-ink">{q.question}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                      <span className="whitespace-nowrap">{q.category}</span>
                      {flagged && (
                        <span className="inline-flex items-center gap-0.5 whitespace-nowrap text-warn">
                          <Bookmark className="size-3 fill-current" aria-hidden />
                          あとで回答
                        </span>
                      )}
                    </span>
                  </span>
                  {answer ? (
                    <span className="font-num grid size-9 shrink-0 place-items-center rounded-full bg-navy text-sm font-semibold text-white">
                      <span className="sr-only">回答 </span>
                      {answer}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-md bg-warn-50 px-2 py-1 text-xs font-medium text-warn">未回答</span>
                  )}
                  <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-safe pt-3 backdrop-blur">
        <div className="mx-auto grid max-w-3xl grid-cols-[auto_1fr] gap-2 px-4 sm:px-6">
          <Button variant="outline" size="lg" onClick={() => router.push("/test")} className="px-4">
            <ArrowLeft aria-hidden />
            回答に戻る
          </Button>
          <Button size="lg" variant="navy" onClick={() => (unanswered > 0 ? setConfirmOpen(true) : submit())}>
            <Send aria-hidden />
            回答を提出する
          </Button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="size-5 text-warn" aria-hidden />
              未回答の設問があります
            </DialogTitle>
            <DialogDescription>
              <span className="font-num font-semibold">{unanswered}</span>
              問が未回答です。未回答の設問は不正解ではなく「未回答」として集計され、得点には含まれません。このまま提出しますか？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmOpen(false);
                const first = session.questionIds.findIndex((id) => !session.answers[id]);
                if (first >= 0) jump(first);
              }}
            >
              未回答の設問に戻る
            </Button>
            <Button variant="navy" onClick={submit}>
              このまま提出する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stat({ label, value, total, tone }: { label: string; value: number; total?: number; tone?: "warn" }) {
  return (
    <div className={cn("rounded-xl border p-3 sm:p-4", tone === "warn" ? "border-warn/30 bg-warn-50" : "border-line")}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1">
        <span className={cn("font-num text-2xl font-semibold", tone === "warn" ? "text-warn" : "text-navy")}>{value}</span>
        {total !== undefined && <span className="font-num text-sm text-muted"> / {total}</span>}
      </dd>
    </div>
  );
}
