import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { LoadingState } from "@/components/quiz/empty-state";
import { ResultGate } from "@/components/result/result-gate";
import { AnswersView } from "@/components/result/answers-view";

export const metadata: Metadata = {
  title: "解答・解説",
  robots: { index: false, follow: false },
};

export default function AnswersPage() {
  return (
    <>
      <SiteHeader />
      <ResultGate>
        <Suspense fallback={<LoadingState />}>
          <AnswersView />
        </Suspense>
      </ResultGate>
      <SiteFooter />
    </>
  );
}
