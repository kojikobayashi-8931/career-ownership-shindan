"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock3, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ZodiacSeals } from "@/components/site/zodiac-seal";
import { currentEdition } from "@/data";
import { formatMinutes, getModeTitle, questionIdsForMode, type QuizMode } from "@/lib/quiz/modes";
import { startSession, useQuizSession } from "@/hooks/use-quiz";
import { cn } from "@/lib/utils";

export function ModeSelector({ modes }: { modes: QuizMode[] }) {
  const router = useRouter();
  const { session: existing } = useQuizSession();
  const [pending, setPending] = useState<QuizMode | null>(null);

  function begin(mode: QuizMode) {
    if (mode.id === "retry") return;
    startSession(mode.id, questionIdsForMode(currentEdition, mode.id));
    router.push("/test");
  }

  function onSelect(mode: QuizMode) {
    const hasProgress = existing && Object.keys(existing.answers).length > 0;
    if (hasProgress) setPending(mode);
    else begin(mode);
  }

  const existingAnswered = existing ? existing.questionIds.filter((id) => existing.answers[id]).length : 0;

  return (
    <>
      <ul className="mt-8 space-y-3">
        {modes.map((m, i) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onSelect(m)}
              className={cn(
                "group flex w-full flex-col gap-3 rounded-xl border bg-white p-5 text-left transition-colors sm:flex-row sm:items-center sm:gap-6 sm:p-6",
                "border-line hover:border-teal hover:bg-teal-50/40",
                i === 0 && "border-navy/25",
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ZodiacSeals
                    groups={currentEdition.yearGroups.filter((g) => m.id === "all" || m.id === `group:${g.id}`)}
                    className="text-xl"
                  />
                  <h2 className="text-lg font-bold">{m.title}</h2>
                  {i === 0 && (
                    <span className="rounded bg-navy px-1.5 py-0.5 text-[11px] font-medium text-white">おすすめ</span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed">{m.scope}</p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line pt-3 sm:w-48 sm:shrink-0 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <dl className="flex gap-4 text-sm sm:flex-col sm:items-end sm:gap-1">
                  <div className="flex items-center gap-1.5">
                    <dt>
                      <ListChecks className="size-4 text-muted" aria-label="問題数" />
                    </dt>
                    <dd>
                      <span className="font-num text-lg font-semibold text-navy">{m.questionCount}</span>問
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt>
                      <Clock3 className="size-4 text-muted" aria-label="想定所要時間" />
                    </dt>
                    <dd className="font-num">{formatMinutes(m.minutes)}</dd>
                  </div>
                </dl>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-teal">
                  開始
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>受験途中のテストがあります</DialogTitle>
            <DialogDescription>
              「{existing ? getModeTitle(currentEdition, existing.mode) : ""}」を
              <span className="font-num">
                {existingAnswered}/{existing?.questionIds.length ?? 0}
              </span>
              問回答済みです。新しく開始すると、途中の回答は破棄されます。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => router.push("/test")}>
              続きから再開する
            </Button>
            <Button onClick={() => pending && begin(pending)}>
              新しく開始する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
