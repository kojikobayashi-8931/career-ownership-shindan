"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { AlertTriangle, BookOpenCheck, ChevronRight, Info, ListRestart, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, LoadingState } from "@/components/quiz/empty-state";
import { ShareButtons } from "@/components/site/share-buttons";
import { ZodiacSeal } from "@/components/site/zodiac-seal";
import { ScoreRing } from "./score-ring";
import { RecordNotice } from "./record-notice";
import { BarLegend, BreakdownBars } from "./breakdown-bars";
import { startSession, useStoredResult } from "@/hooks/use-quiz";
import { getModeTitle } from "@/lib/quiz/modes";
import { RANK_DISCLAIMER, RANKS } from "@/lib/quiz/rank";
import { scoreQuiz } from "@/lib/quiz/scoring";
import { cn, formatJpDate, formatRate } from "@/lib/utils";

/** shareUrl はサーバー側の環境変数から決まるため、ページから受け取る */
export function ResultView({ shareUrl }: { shareUrl: string }) {
  const router = useRouter();
  const { edition, result, ready } = useStoredResult();
  const score = useMemo(
    () => (result ? scoreQuiz(edition, result.questionIds, result.answers) : null),
    [edition, result],
  );

  if (!ready) return <LoadingState />;
  if (!result || !score) {
    return (
      <main id="main" className="flex-1">
        <EmptyState title="受験結果がありません" body="テストを受験して回答を提出すると、ここに結果が表示されます。" />
      </main>
    );
  }

  const submitted = formatJpDate(result.submittedAt.slice(0, 10));
  const groupMark = (key: string) => {
    const zodiac = edition.yearGroups.find((g) => g.id === key)?.zodiac;
    return zodiac && <ZodiacSeal zodiac={zodiac} className="mr-2 align-middle text-base" />;
  };
  const groupLabel = (key: string) => edition.yearGroups.find((g) => g.id === key)?.longLabel ?? key;

  // 再受験は出題が限られ正答率の意味が変わるため、成績は載せない
  const shareText =
    result.mode === "retry"
      ? `${edition.title}を受けました。`
      : `「${edition.title}」（${getModeTitle(edition, result.mode)}）の結果は、正答率${formatRate(score.rate)}%・ランク${score.rank.id}でした。`;

  function retryIncorrect() {
    if (!score || score.incorrectIds.length === 0) return;
    startSession("retry", score.incorrectIds);
    router.push("/test");
  }

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="sr-only">テスト結果</h1>
        {result.record === "failed" && <RecordNotice editionId={edition.id} result={result} />}

        <Card className="overflow-hidden">
          <div className="p-5 sm:p-8">
            {/* ヘッダー */}
            <p className="text-sm text-muted">人事・採用・労務 法改正理解度テスト</p>
            <p className="mt-0.5 text-xs text-muted">
              {getModeTitle(edition, result.mode)}・{submitted}提出
            </p>

            {/* 総合結果 */}
            <div className="mt-6 grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-4 sm:mt-7 sm:gap-x-8">
              <ScoreRing rate={score.rate} correct={score.correct} total={score.total} />
              <div className="min-w-0">
                <span className="inline-flex items-center rounded-lg bg-teal-50 px-3 py-1 text-sm font-medium text-teal-700">
                  ランク <span className="font-num ml-1.5 font-semibold">{score.rank.id}</span>
                </span>
                <p className="mt-2.5 whitespace-nowrap leading-none text-navy">
                  <span className="font-num text-[34px] font-bold tracking-tight sm:text-5xl">
                    {score.correct} / {score.total}
                  </span>
                  <span className="ml-1.5 text-xl font-bold sm:text-3xl">点</span>
                </p>
                <p className="mt-3 text-[15px] font-bold leading-snug text-navy sm:text-lg">{score.rank.label}</p>
                <p className="mt-2 hidden text-sm leading-relaxed text-ink sm:block">{score.rank.comment}</p>
              </div>
              <p className="col-span-2 text-sm leading-relaxed text-ink sm:hidden">{score.rank.comment}</p>
            </div>

            <dl className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <Count label="正解" value={score.correct} dot="bg-ok" />
              <Count label="不正解" value={score.incorrect} dot="bg-ng" />
              <Count label="未回答" value={score.unanswered} dot="bg-line" />
            </dl>

            <hr className="my-7 border-line sm:my-8" />

            {/* 年度別 */}
            <section aria-labelledby="by-year">
              <h2 id="by-year" className="text-base font-bold sm:text-lg">
                年度別の理解度
              </h2>
              <div className="mt-5">
                <BreakdownBars items={score.byYearGroup} showCounts labelOf={(i) => groupLabel(i.key)} markOf={(i) => groupMark(i.key)} />
              </div>
            </section>

            <hr className="my-7 border-line sm:my-8" />

            {/* カテゴリ別 */}
            <section aria-labelledby="by-category">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                <h2 id="by-category" className="text-base font-bold sm:text-lg">
                  カテゴリ別の理解度
                </h2>
                <BarLegend />
              </div>
              <div className="mt-5">
                <BreakdownBars items={score.byCategory} colorByRate />
              </div>
            </section>
          </div>

          {/* ランク基準と注意書き */}
          <div className="border-t border-line bg-surface px-5 py-4 sm:px-8">
            <ol className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted" aria-label="ランク基準">
              {RANKS.map((r) => (
                <li key={r.id} className={cn(r.id === score.rank.id && "font-semibold text-navy")}>
                  <span className="font-num">{r.id}</span>：{r.minRate > 0 ? `${r.minRate}%以上` : "60%未満"}
                </li>
              ))}
            </ol>
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {RANK_DISCLAIMER}
            </p>
          </div>
        </Card>

        {/* 主要アクション */}
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Button asChild size="lg">
            <Link href="/answers">
              <BookOpenCheck aria-hidden />
              解答・解説を見る
            </Link>
          </Button>
          <Button size="lg" variant="outline" onClick={retryIncorrect} disabled={score.incorrectIds.length === 0}>
            <ListRestart aria-hidden />
            間違えた問題だけ再受験する
            <span className="font-num text-sm text-muted">({score.incorrectIds.length}問)</span>
          </Button>
        </div>

        {/* 復習すべき分野 */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle as="h2">復習すべき分野</CardTitle>
            <p className="text-xs text-muted">正答率70%未満の分野を、正答率の低い順に表示しています。</p>
          </CardHeader>
          <CardContent>
            {score.weakCategories.length === 0 ? (
              <p className="rounded-lg bg-ok-50 px-4 py-3 text-sm text-ok">
                正答率70%未満の分野はありません。解説で知識の定着を確認しましょう。
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {score.weakCategories.map((c) => (
                  <li key={c.key}>
                    <Link
                      href={`/answers?category=${encodeURIComponent(c.key)}`}
                      className="flex items-center gap-3 py-3 text-sm hover:text-teal"
                    >
                      <AlertTriangle className="size-4 shrink-0 text-ng" aria-hidden />
                      <span className="flex-1 font-medium text-navy">{c.label}</span>
                      <span className="font-num text-xs text-muted">
                        {c.correct}/{c.total}問・{formatRate(c.rate)}%
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* シェア */}
        <section aria-labelledby="share" className="mt-8">
          <h2 id="share" className="text-center text-sm font-bold">
            このテストをシェアする
          </h2>
          <ShareButtons url={shareUrl} text={shareText} className="mx-auto mt-3 max-w-md" />
          {result.mode !== "retry" && (
            <p className="mt-2 text-center text-xs leading-relaxed text-muted">
              Xでは正答率とランクが投稿文に入ります（投稿前に編集できます）。
              <br />
              会社名・氏名などは含まれません。
            </p>
          )}
        </section>

        <div className="mt-10 flex justify-center">
          <Button asChild variant="ghost">
            <Link href="/modes">
              <RotateCcw aria-hidden />
              別のモード・もう一度受験する
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

function Count({ label, value, dot }: { label: string; value: number; dot: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span aria-hidden className={cn("size-2 rounded-full", dot)} />
      <dt className="text-muted">{label}</dt>
      <dd className="font-num font-semibold text-navy">{value}</dd>
    </div>
  );
}
