import { CHOICE_KEYS, type ChoiceKey, type Edition } from "@/lib/types";
import { getModes, getModeTitle, type ModeId } from "@/lib/quiz/modes";
import { normalizeRespondent, validateRespondent, type Respondent, type RespondentErrors } from "@/lib/quiz/respondent";
import { scoreQuiz, type AnswerMap } from "@/lib/quiz/scoring";

export interface Submission {
  submissionId: string;
  mode: ModeId;
  questionIds: string[];
  answers: AnswerMap;
  respondent: Respondent;
}

/** スプレッドシートの1行。見出し名と値の組（GAS側は見出し名で列を探す） */
export type SheetRecord = { header: string; value: string | number }[];

export type ParsedSubmission =
  | { ok: true; submission: Submission }
  | { ok: false; error: string; fields?: RespondentErrors };

/** ブラウザから届いたデータを検証する。得点は受け取らず、サーバーで採点し直す */
export function parseSubmission(edition: Edition, body: unknown): ParsedSubmission {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid_body" };
  const b = body as Record<string, unknown>;

  if (typeof b.submissionId !== "string" || !/^[A-Za-z0-9-]{8,64}$/.test(b.submissionId))
    return { ok: false, error: "invalid_submission_id" };

  const modeIds: string[] = [...getModes(edition).map((m) => m.id), "retry"];
  if (typeof b.mode !== "string" || !modeIds.includes(b.mode)) return { ok: false, error: "invalid_mode" };

  const validIds = new Set(edition.questions.map((q) => q.id));
  const ids = b.questionIds;
  if (!Array.isArray(ids) || ids.length === 0 || new Set(ids).size !== ids.length || !ids.every((id) => validIds.has(id)))
    return { ok: false, error: "invalid_questions" };

  const src = (b.answers && typeof b.answers === "object" ? b.answers : {}) as Record<string, unknown>;
  const answers: AnswerMap = {};
  for (const id of ids as string[]) {
    if (CHOICE_KEYS.includes(src[id] as ChoiceKey)) answers[id] = src[id] as ChoiceKey;
  }

  const respondent = normalizeRespondent(b.respondent);
  const fields = validateRespondent(respondent);
  if (Object.keys(fields).length > 0) return { ok: false, error: "invalid_respondent", fields };

  return {
    ok: true,
    submission: { submissionId: b.submissionId, mode: b.mode as ModeId, questionIds: ids as string[], answers, respondent },
  };
}

export function buildRecord(edition: Edition, s: Submission): SheetRecord {
  const score = scoreQuiz(edition, s.questionIds, s.answers);
  const numberOf = new Map(edition.questions.map((q) => [q.id, q.number]));
  const numbers = (verdict: string) =>
    s.questionIds
      .filter((id) => score.verdicts[id] === verdict)
      .map((id) => `問${numberOf.get(id)}`)
      .join("、");

  return [
    { header: "会社名", value: s.respondent.company },
    { header: "氏名", value: s.respondent.name },
    { header: "メールアドレス", value: s.respondent.email },
    { header: "テスト", value: getModeTitle(edition, s.mode) },
    { header: "得点", value: score.correct },
    { header: "満点", value: score.total },
    { header: "正答率（%）", value: score.rate },
    { header: "ランク", value: score.rank.id },
    { header: "不正解数", value: score.incorrect },
    { header: "未回答数", value: score.unanswered },
    // 受験していない年度は空欄にする
    ...edition.yearGroups.map((g) => ({
      header: `${g.label}の正答率（%）`,
      value: score.byYearGroup.find((i) => i.key === g.id)?.rate ?? "",
    })),
    { header: "復習すべき分野", value: score.weakCategories.map((c) => c.label).join("、") },
    { header: "不正解の設問", value: numbers("incorrect") },
    { header: "未回答の設問", value: numbers("unanswered") },
    { header: "テスト版", value: edition.id },
  ];
}
