"use client";

import Link from "next/link";
import { ClipboardCheck, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { currentEdition } from "@/data";
import { getModeTitle } from "@/lib/quiz/modes";
import { useQuizSession, useStoredResult } from "@/hooks/use-quiz";

/**
 * 途中の受験に戻るボタン。
 * - 提出済みで受験者情報が未入力 →「結果の確認を続ける」（入力画面へ）
 * - 回答の途中 →「続きから再開」
 */
export function ResumeBanner() {
  const { session } = useQuizSession();
  const { result } = useStoredResult();
  const pendingResult = result && !result.unlockedAt;
  return (
    <>
      {pendingResult && (
        <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
          <Link href="/result" title={getModeTitle(currentEdition, result.mode)}>
            <ClipboardCheck aria-hidden />
            結果の確認を続ける
          </Link>
        </Button>
      )}
      {session && (
        <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
          <Link href="/test">
            <RotateCcw aria-hidden />
            続きから再開
            <span className="font-num text-sm text-muted" title={getModeTitle(currentEdition, session.mode)}>
              {session.questionIds.filter((id) => session.answers[id]).length}/{session.questionIds.length}問
            </span>
          </Link>
        </Button>
      )}
    </>
  );
}
