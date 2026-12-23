import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { AnswerReview } from "@/components/quiz/answer-review";

export const metadata: Metadata = {
  title: "回答確認",
  robots: { index: false, follow: false },
};

export default function ReviewPage() {
  return (
    <>
      <SiteHeader />
      <AnswerReview />
    </>
  );
}
