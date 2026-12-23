import type { Respondent, RespondentErrors } from "./respondent";
import { ensureSubmissionId, updateResult, type StoredResult } from "./storage";

export type SubmitOutcome = { status: "sent" | "failed" } | { status: "invalid"; fields: RespondentErrors };

/**
 * 結果をサーバー経由で記録し、結果画面を表示できる状態にする。
 * 通信や記録に失敗しても受験者は結果を見られるようにし、後から再送信できる。
 */
export async function submitResult(editionId: string, result: StoredResult, respondent: Respondent): Promise<SubmitOutcome> {
  const submissionId = ensureSubmissionId(editionId, result);
  let sent = false;
  try {
    const res = await fetch("/api/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionId,
        mode: result.mode,
        questionIds: result.questionIds,
        answers: result.answers,
        respondent,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; fields?: RespondentErrors } | null;
    if (res.status === 400 && data?.fields) return { status: "invalid", fields: data.fields };
    sent = res.ok && data?.ok === true;
  } catch {
    sent = false;
  }
  const status = sent ? "sent" : "failed";
  updateResult(editionId, result.submittedAt, {
    record: status,
    unlockedAt: result.unlockedAt ?? new Date().toISOString(),
  });
  return { status };
}
