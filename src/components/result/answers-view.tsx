"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, ListRestart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingState } from "@/components/quiz/empty-state";
import { ExplanationCard } from "./explanation-card";
import { getQuestion, startSession, useStoredResult } from "@/hooks/use-quiz";
import { scoreQuiz, type Verdict } from "@/lib/quiz/scoring";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | Verdict;

const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "すべて" },
  { id: "correct", label: "正解" },
  { id: "incorrect", label: "不正解" },
  { id: "unanswered", label: "未回答" },
];

export function AnswersView() {
  const router = useRouter();
  const params = useSearchParams();
  const { edition, result, ready } = useStoredResult();
  // URLクエリ（?category=…&status=…）で初期フィルタを指定可能。
  // 画面遷移中は window.location がまだ遷移前のURLを指すため、必ず useSearchParams から読む
  const [status, setStatus] = useState<StatusFilter>(() => {
    const s = params.get("status") as StatusFilter | null;
    return s && STATUS_TABS.some((t) => t.id === s) ? s : "all";
  });
  const [group, setGroup] = useState("all");
  const [category, setCategory] = useState(() => params.get("category") ?? "all");

  const score = useMemo(
    () => (result ? scoreQuiz(edition, result.questionIds, result.answers) : null),
    [edition, result],
  );

  if (!ready) return <LoadingState />;
  if (!result || !score) {
    return (
      <main id="main" className="flex-1">
        <EmptyState title="受験結果がありません" body="テストを受験して回答を提出すると、解答・解説を確認できます。" />
      </main>
    );
  }

  const rows = result.questionIds.map((id, i) => ({
    q: getQuestion(id),
    n: i + 1,
    verdict: score.verdicts[id],
    answer: result.answers[id],
  }));

  const groups = edition.yearGroups.filter((g) => rows.some((r) => r.q.yearGroupId === g.id));
  const categories = score.byCategory.map((c) => c.key);

  // 年度・カテゴリで絞った上でのステータス件数
  const scoped = rows.filter(
    (r) => (group === "all" || r.q.yearGroupId === group) && (category === "all" || r.q.category === category),
  );
  const counts: Record<StatusFilter, number> = {
    all: scoped.length,
    correct: scoped.filter((r) => r.verdict === "correct").length,
    incorrect: scoped.filter((r) => r.verdict === "incorrect").length,
    unanswered: scoped.filter((r) => r.verdict === "unanswered").length,
  };
  const visible = scoped.filter((r) => status === "all" || r.verdict === status);

  function retryIncorrect() {
    if (score!.incorrectIds.length === 0) return;
    startSession("retry", score!.incorrectIds);
    router.push("/test");
  }

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Link href="/result" className="inline-flex items-center gap-1 text-sm text-teal hover:underline">
          <ArrowLeft className="size-4" aria-hidden />
          結果に戻る
        </Link>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">解答・解説</h1>

        {/* フィルタ */}
        <div className="sticky top-14 z-20 -mx-4 mt-6 border-b border-line bg-white/95 px-4 pb-3 pt-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-4">
          <div role="tablist" aria-label="正誤で絞り込み" className="grid grid-cols-4 gap-1 rounded-lg bg-surface p-1">
            {STATUS_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={status === t.id}
                onClick={() => setStatus(t.id)}
                className={cn(
                  "flex h-10 flex-col items-center justify-center rounded-md text-xs leading-tight transition-colors sm:flex-row sm:gap-1.5 sm:text-sm",
                  status === t.id ? "bg-white font-medium text-navy shadow-sm" : "text-muted hover:text-navy",
                )}
              >
                {t.label}
                <span className="font-num text-[11px] sm:text-xs">{counts[t.id]}</span>
              </button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="sr-only">年度で絞り込み</span>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy"
              >
                <option value="all">すべての年度</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="sr-only">カテゴリで絞り込み</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy"
              >
                <option value="all">すべてのカテゴリ</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted" aria-live="polite">
          <span className="font-num font-semibold text-navy">{visible.length}</span> 問を表示中
        </p>

        <div className="mt-3 space-y-4">
          {visible.length === 0 && (
            <p className="rounded-xl border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
              条件に該当する設問はありません
            </p>
          )}
          {visible.map((r) => (
            <ExplanationCard
              key={r.q.id}
              question={r.q}
              displayNumber={r.n}
              yearLabel={edition.yearGroups.find((g) => g.id === r.q.yearGroupId)?.label ?? String(r.q.year)}
              userAnswer={r.answer}
              verdict={r.verdict}
            />
          ))}
        </div>

        <div className="mt-10 grid gap-2 sm:grid-cols-2">
          <Button size="lg" onClick={retryIncorrect} disabled={score.incorrectIds.length === 0}>
            <ListRestart aria-hidden />
            間違えた問題だけ再受験する（<span className="font-num">{score.incorrectIds.length}</span>問）
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/modes">別のモードで受験する</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
