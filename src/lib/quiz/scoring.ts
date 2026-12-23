import type { ChoiceKey, Edition, Question } from "@/lib/types";
import { getRank, REVIEW_THRESHOLD, type Rank } from "./rank";

export type AnswerMap = Record<string, ChoiceKey | undefined>;
export type Verdict = "correct" | "incorrect" | "unanswered";

export interface BreakdownItem {
  key: string;
  label: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  /** 正答率（0〜100、小数第1位まで） */
  rate: number;
}

export interface QuizResult {
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  rate: number;
  rank: Rank;
  byYearGroup: BreakdownItem[];
  byCategory: BreakdownItem[];
  /** 復習すべき分野（正答率がしきい値未満、正答率の低い順） */
  weakCategories: BreakdownItem[];
  verdicts: Record<string, Verdict>;
  incorrectIds: string[];
}

export function judge(q: Question, answer: ChoiceKey | undefined): Verdict {
  if (!answer) return "unanswered";
  return answer === q.answer ? "correct" : "incorrect";
}

/** 正答率を 0〜100・小数第1位で返す（0問なら0） */
export function toRate(correct: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((correct / total) * 1000) / 10;
}

function breakdown(
  questions: Question[],
  verdicts: Record<string, Verdict>,
  keyOf: (q: Question) => string,
  labelOf: (key: string) => string,
): BreakdownItem[] {
  const map = new Map<string, BreakdownItem>();
  for (const q of questions) {
    const key = keyOf(q);
    const item =
      map.get(key) ??
      ({ key, label: labelOf(key), total: 0, correct: 0, incorrect: 0, unanswered: 0, rate: 0 } as BreakdownItem);
    item.total += 1;
    item[verdicts[q.id]] += 1;
    map.set(key, item);
  }
  return [...map.values()].map((i) => ({ ...i, rate: toRate(i.correct, i.total) }));
}

/**
 * 採点。questionIds は受験した設問（モードにより異なる）。
 * UIに依存しない純粋関数。
 */
export function scoreQuiz(edition: Edition, questionIds: string[], answers: AnswerMap): QuizResult {
  const byId = new Map(edition.questions.map((q) => [q.id, q]));
  const questions = questionIds.map((id) => {
    const q = byId.get(id);
    if (!q) throw new Error(`Unknown question id: ${id}`);
    return q;
  });

  const verdicts: Record<string, Verdict> = {};
  for (const q of questions) verdicts[q.id] = judge(q, answers[q.id]);

  const count = (v: Verdict) => questions.filter((q) => verdicts[q.id] === v).length;
  const correct = count("correct");
  const incorrect = count("incorrect");
  const unanswered = count("unanswered");
  const rate = toRate(correct, questions.length);

  const groupOrder = edition.yearGroups.map((g) => g.id);
  const byYearGroup = breakdown(
    questions,
    verdicts,
    (q) => q.yearGroupId,
    (key) => edition.yearGroups.find((g) => g.id === key)?.label ?? key,
  ).sort((a, b) => groupOrder.indexOf(a.key) - groupOrder.indexOf(b.key));

  // カテゴリは初出の設問番号順
  const firstSeen = new Map<string, number>();
  for (const q of questions) if (!firstSeen.has(q.category)) firstSeen.set(q.category, q.number);
  const byCategory = breakdown(questions, verdicts, (q) => q.category, (k) => k).sort(
    (a, b) => (firstSeen.get(a.key) ?? 0) - (firstSeen.get(b.key) ?? 0),
  );

  const weakCategories = byCategory
    .filter((c) => c.rate < REVIEW_THRESHOLD)
    .sort((a, b) => a.rate - b.rate || b.total - a.total);

  return {
    total: questions.length,
    correct,
    incorrect,
    unanswered,
    rate,
    rank: getRank(rate),
    byYearGroup,
    byCategory,
    weakCategories,
    verdicts,
    incorrectIds: questions.filter((q) => verdicts[q.id] === "incorrect").map((q) => q.id),
  };
}
