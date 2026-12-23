"use client";

import { useRef, useState } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeRespondent, validateRespondent, type Respondent, type RespondentErrors } from "@/lib/quiz/respondent";
import { loadRespondent, saveRespondent, type StoredResult } from "@/lib/quiz/storage";
import { submitResult } from "@/lib/quiz/submit-result";
import { PRIVACY_POLICY_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

type Field = keyof Respondent;

const FIELDS: { id: Field; label: string; type: string; autoComplete: string; placeholder: string; hint?: string }[] = [
  { id: "company", label: "会社名", type: "text", autoComplete: "organization", placeholder: "株式会社〇〇" },
  {
    id: "email",
    label: "メールアドレス",
    type: "email",
    autoComplete: "email",
    placeholder: "name@company.co.jp",
    hint: "会社のメールアドレスを入力してください",
  },
  { id: "name", label: "氏名", type: "text", autoComplete: "name", placeholder: "山田 太郎" },
];

export function RespondentForm({ editionId, result }: { editionId: string; result: StoredResult }) {
  // このフォームは localStorage 読込後にのみ描画されるため、前回の入力をここで読み込める
  const [values, setValues] = useState<Respondent>(loadRespondent);
  const [errors, setErrors] = useState<RespondentErrors>({});
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function showErrors(next: RespondentErrors) {
    setErrors(next);
    const first = FIELDS.find((f) => next[f.id]);
    if (first) formRef.current?.querySelector<HTMLInputElement>(`[name="${first.id}"]`)?.focus();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const respondent = normalizeRespondent(values);
    setValues(respondent);
    const found = validateRespondent(respondent);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    saveRespondent(respondent);
    // 成功・失敗とも保存済みの結果が更新され、ResultGate が結果画面に切り替える
    const outcome = await submitResult(editionId, result, respondent);
    window.scrollTo({ top: 0 });
    if (outcome.status === "invalid") {
      setSending(false);
      showErrors(outcome.fields);
    }
  }

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-lg px-4 py-8 sm:px-6 sm:py-14">
        <p className="flex items-center gap-1.5 text-sm font-medium text-teal-700">
          <CheckCircle2 className="size-4" aria-hidden />
          回答を提出しました
        </p>
        <h1 className="mt-2 text-2xl font-bold">結果を表示するための情報入力</h1>
        <p className="mt-2 text-sm leading-relaxed">以下を入力すると、得点・ランク・解説を確認できます。</p>

        <Card className="mt-6 p-5 sm:p-7">
          <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-5">
            {FIELDS.map((f) => {
              const error = errors[f.id];
              const describedBy = error ? `${f.id}-error` : f.hint ? `${f.id}-hint` : undefined;
              return (
                <div key={f.id}>
                  <label htmlFor={f.id} className="flex items-center gap-2 text-sm font-bold text-navy">
                    {f.label}
                    <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-700">必須</span>
                  </label>
                  <input
                    id={f.id}
                    name={f.id}
                    type={f.type}
                    required
                    autoComplete={f.autoComplete}
                    placeholder={f.placeholder}
                    value={values[f.id]}
                    disabled={sending}
                    aria-invalid={!!error}
                    aria-describedby={describedBy}
                    onChange={(e) => {
                      setValues((v) => ({ ...v, [f.id]: e.target.value }));
                      if (error) setErrors((prev) => ({ ...prev, [f.id]: undefined }));
                    }}
                    className={cn(
                      "mt-2 h-12 w-full rounded-lg border bg-white px-3.5 text-base text-navy placeholder:text-muted/60 disabled:bg-surface",
                      error ? "border-ng" : "border-line",
                    )}
                  />
                  {error ? (
                    <p id={`${f.id}-error`} role="alert" className="mt-1.5 text-xs text-ng">
                      {error}
                    </p>
                  ) : (
                    f.hint && (
                      <p id={`${f.id}-hint`} className="mt-1.5 text-xs text-muted">
                        {f.hint}
                      </p>
                    )
                  )}
                </div>
              );
            })}

            <p className="rounded-lg bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
              ご入力いただいた情報とテスト結果は、株式会社NODIAが取得・記録し、テスト結果の集計・分析および当社サービスに関するご案内のために利用します。詳しくは
              <a
                href={PRIVACY_POLICY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal underline underline-offset-2"
              >
                プライバシーポリシー
              </a>
              をご確認ください。入力内容は、次回の入力を省くためこの端末のブラウザにも保存されます。
            </p>

            <Button type="submit" size="lg" className="w-full" disabled={sending}>
              {sending ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden />
                  送信中…
                </>
              ) : (
                <>
                  同意して結果を見る
                  <ArrowRight aria-hidden />
                </>
              )}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
