import type { Metadata } from "next";
import { QuizRunner } from "@/components/quiz/quiz-runner";

export const metadata: Metadata = {
  title: "テスト回答",
  robots: { index: false, follow: false },
};

export default function TestPage() {
  return <QuizRunner />;
}
