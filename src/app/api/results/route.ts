import { currentEdition } from "@/data";
import { buildRecord, parseSubmission } from "@/lib/server/result-record";

export const maxDuration = 30;

const MAX_BODY_BYTES = 20_000;

const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** 他サイトのページからの送信を断る */
function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * 受験結果を Google スプレッドシート（Apps Script のウェブアプリ）へ記録する。
 * 接続先と合言葉はサーバー側の環境変数だけに置き、ブラウザへは渡さない。
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return reply(403, { ok: false, error: "forbidden" });

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return reply(413, { ok: false, error: "too_large" });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { ok: false, error: "invalid_json" });
  }

  const parsed = parseSubmission(currentEdition, body);
  if (!parsed.ok) return reply(400, { ok: false, error: parsed.error, fields: parsed.fields });

  const url = process.env.SHEETS_WEBHOOK_URL?.trim();
  const secret = process.env.SHEETS_WEBHOOK_SECRET?.trim();
  if (!url || !secret) {
    console.error("[results] SHEETS_WEBHOOK_URL / SHEETS_WEBHOOK_SECRET が未設定です");
    return reply(503, { ok: false, error: "not_configured" });
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret,
        submissionId: parsed.submission.submissionId,
        record: buildRecord(currentEdition, parsed.submission),
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    // Apps Script は失敗時も 200 を返すことがあるため、本文の ok で判定する
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || data?.ok !== true) {
      // 個人情報はログに出さない
      console.error("[results] 記録に失敗しました", res.status, data?.error ?? "JSON以外の応答（公開設定を確認してください）");
      return reply(502, { ok: false, error: "record_failed" });
    }
    return reply(200, { ok: true });
  } catch (e) {
    console.error("[results] 接続に失敗しました", e instanceof Error ? e.name : "unknown");
    return reply(502, { ok: false, error: "record_failed" });
  }
}
