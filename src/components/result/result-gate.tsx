"use client";

import { LoadingState } from "@/components/quiz/empty-state";
import { useStoredResult } from "@/hooks/use-quiz";
import { RespondentForm } from "./respondent-form";

/** 受験者情報の入力が済むまで、結果・解説の代わりに入力フォームを表示する */
export function ResultGate({ children }: { children: React.ReactNode }) {
  const { edition, result, ready } = useStoredResult();
  if (!ready) return <LoadingState />;
  if (result && !result.unlockedAt) return <RespondentForm key={result.submittedAt} editionId={edition.id} result={result} />;
  return children;
}
