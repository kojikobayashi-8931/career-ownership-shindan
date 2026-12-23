"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bookmark, ClipboardCheck, LayoutGrid } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { NodiaLogo } from "@/components/site/nodia-logo";
import { ChoiceCard } from "./choice-card";
import { QuestionNavigator } from "./question-navigator";
import { EmptyState, LoadingState } from "./empty-state";
import { getQuestion, useQuizSession } from "@/hooks/use-quiz";
import { getModeTitle } from "@/lib/quiz/modes";
import { CHOICE_KEYS, type ChoiceKey } from "@/lib/types";

/** 選択した回答が見えてから次へ進むまでの時間（ミリ秒） */
const ADVANCE_DELAY = 400;

export function QuizRunner() {
  const router = useRouter();
  const quiz = useQuizSession();
  const { session, ready, edition, answeredCount } = quiz;
  const [navOpen, setNavOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const advanceTimer = useRef<number | null>(null);
  const [advancing, setAdvancing] = useState(false);

  const index = session?.currentIndex ?? 0;
  const total = session?.questionIds.length ?? 0;
  const qid = session?.questionIds[index];
  const question = qid ? getQuestion(qid) : null;
  const selected = qid ? session?.answers[qid] : undefined;
  const isLast = index === total - 1;
  const isFlagged = !!(qid && session?.flagged.includes(qid));

  // 設問切替時：先頭へスクロールし見出しにフォーカス（スクリーンリーダー向け）
  useEffect(() => {
    if (!question) return;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [question]);

  const goNext = useCallback(() => {
    if (!session) return;
    if (isLast) router.push("/review");
    else quiz.goTo(index + 1);
  }, [session, isLast, router, quiz, index]);

  const goPrev = useCallback(() => quiz.goTo(index - 1), [quiz, index]);

  /** 回答を選ぶと保存し、少し間を置いて自動で次へ進む（進むまでの連打は無視する） */
  const choose = useCallback(
    (key: ChoiceKey) => {
      if (!session || !qid || advanceTimer.current !== null) return;
      quiz.select(qid, key);
      // 最後の設問か、全問に回答済み（回答確認からの修正など）なら回答確認へ
      const complete = session.questionIds.every((id) => id === qid || session.answers[id]);
      setAdvancing(true);
      advanceTimer.current = window.setTimeout(() => {
        advanceTimer.current = null;
        setAdvancing(false);
        if (isLast || complete) router.push("/review");
        else quiz.goTo(index + 1);
      }, ADVANCE_DELAY);
    },
    [session, qid, quiz, isLast, router, index],
  );

  // 別の画面へ移ったら自動送りを取り消す
  useEffect(
    () => () => {
      if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    },
    [],
  );

  // キーボード操作：1-4 / A-D で選択、←→で移動
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!qid || navOpen || advancing || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      const k = e.key.toUpperCase();
      const byNum = ["1", "2", "3", "4"].indexOf(k);
      if (byNum >= 0) choose(CHOICE_KEYS[byNum]);
      else if ((CHOICE_KEYS as readonly string[]).includes(k)) choose(k as ChoiceKey);
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [qid, navOpen, advancing, choose, goNext, goPrev]);

  if (!ready) return <LoadingState />;
  if (!session || !question) {
    return (
      <main id="main" className="flex-1">
        <EmptyState
          title="受験中のテストはありません"
          body="受験モードを選択してテストを開始してください。回答状況はこの端末のブラウザに自動保存されます。"
        />
      </main>
    );
  }

  const group = edition.yearGroups.find((g) => g.id === question.yearGroupId);

  return (
    <>
      {/* 進捗ヘッダー */}
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="hidden shrink-0 sm:block">
            <NodiaLogo />
            <span className="sr-only">トップへ戻る</span>
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] text-muted">{getModeTitle(edition, session.mode)}</p>
            <p className="text-sm text-navy" aria-live="polite">
              <span className="sr-only">現在の設問 </span>
              <span className="font-num text-base font-semibold">{index + 1}</span>
              <span className="font-num text-muted"> / {total}</span>
              <span className="ml-3 text-xs text-muted">
                回答済み <span className="font-num font-semibold text-navy">{answeredCount}</span>
              </span>
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setNavOpen(true)} disabled={advancing} aria-haspopup="dialog">
            <LayoutGrid aria-hidden />
            <span>一覧</span>
          </Button>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/review">
              <ClipboardCheck aria-hidden />
              回答確認
            </Link>
          </Button>
        </div>
        <Progress
          value={(answeredCount / total) * 100}
          className="h-1 rounded-none"
          barClassName="rounded-none"
          label={`回答済み ${answeredCount} / ${total} 問`}
        />
      </header>

      <main id="main" className="flex-1">
        <article className="mx-auto max-w-3xl px-4 pb-36 pt-6 sm:px-6 sm:pb-40 sm:pt-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy" className="font-num">
              Q{index + 1}
            </Badge>
            {group && <Badge variant="teal">{group.label}</Badge>}
            <Badge variant="outline">{question.category}</Badge>
            {isFlagged && (
              <Badge variant="warn">
                <Bookmark className="fill-current" aria-hidden />
                あとで回答
              </Badge>
            )}
          </div>

          <h1
            ref={headingRef}
            tabIndex={-1}
            id="question-text"
            className="mt-4 text-[17px] font-bold leading-[1.75] outline-none sm:mt-5 sm:text-xl sm:leading-[1.7]"
          >
            {question.question}
          </h1>

          <p id="advance-hint" className="mt-3 text-xs text-muted">
            {isLast ? "選択すると回答確認へ進みます" : "選択すると自動で次の問題へ進みます"}
          </p>

          <div
            role="radiogroup"
            aria-labelledby="question-text"
            aria-describedby="advance-hint"
            className="mt-4 space-y-3 sm:mt-5"
          >
            {question.choices.map((c) => (
              <ChoiceCard
                key={`${question.id}-${c.key}`}
                choice={c}
                selected={selected === c.key}
                onSelect={() => choose(c.key)}
              />
            ))}
          </div>

          <p className="mt-6 hidden text-xs text-muted sm:block">
            キーボード操作：<kbd className="font-num">1〜4</kbd> で選択、<kbd>←</kbd> <kbd>→</kbd> で前後の設問へ移動
          </p>
        </article>
      </main>

      {/* 操作バー（モバイルで親指が届く位置に固定） */}
      <nav
        aria-label="設問の移動"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-safe pt-3 backdrop-blur supports-[backdrop-filter]:bg-white/90"
      >
        <div className="mx-auto flex max-w-3xl gap-2 px-4 sm:px-6">
          <Button variant="outline" size="lg" onClick={goPrev} disabled={index === 0 || advancing} aria-label="前の問題に戻る" className="px-4">
            <ArrowLeft aria-hidden />
            <span className="hidden sm:inline">前へ</span>
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              quiz.markLater(question.id);
              if (isLast) router.push("/review");
            }}
            disabled={advancing}
            className="flex-1 px-3 text-sm"
            aria-pressed={isFlagged}
          >
            <Bookmark aria-hidden />
            あとで回答
          </Button>
          {/* 回答済みの設問に戻ったときだけ、選び直さずに進むためのボタンを出す */}
          {selected && !advancing && (
            <Button size="lg" onClick={goNext} className="flex-[1.4] px-3">
              {isLast ? "回答確認へ" : "次の問題へ"}
              <ArrowRight aria-hidden />
            </Button>
          )}
        </div>
      </nav>

      <QuestionNavigator
        open={navOpen}
        onOpenChange={setNavOpen}
        session={session}
        onJump={(i) => {
          quiz.goTo(i);
          setNavOpen(false);
        }}
      />
    </>
  );
}
