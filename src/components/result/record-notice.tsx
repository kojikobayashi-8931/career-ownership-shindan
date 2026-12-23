"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadRespondent, type StoredResult } from "@/lib/quiz/storage";
import { submitResult } from "@/lib/quiz/submit-result";

/** 記録に失敗した結果の再送信 */
export function RecordNotice({ editionId, result }: { editionId: string; result: StoredResult }) {
  const [sending, setSending] = useState(false);

  async function resend() {
    setSending(true);
    await submitResult(editionId, result, loadRespondent());
    setSending(false);
  }

  return (
    <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-warn/30 bg-warn-50 px-4 py-3">
      <AlertCircle className="size-5 shrink-0 text-warn" aria-hidden />
      <p className="min-w-0 flex-1 basis-52 text-sm leading-relaxed">
        結果の送信に失敗しました。通信環境を確認して、もう一度送信してください。
      </p>
      <Button size="sm" variant="outline" onClick={resend} disabled={sending}>
        {sending ? "送信中…" : "再送信する"}
      </Button>
    </div>
  );
}
