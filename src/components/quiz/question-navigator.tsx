"use client";

import { Bookmark } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { QuizSession } from "@/lib/quiz/storage";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  session: QuizSession;
  onJump: (index: number) => void;
}

/** 設問一覧（番号グリッド）から任意の設問へ移動 */
export function QuestionNavigator({ open, onOpenChange, session, onJump }: Props) {
  const answered = session.questionIds.filter((id) => session.answers[id]).length;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>設問一覧</DialogTitle>
          <DialogDescription>
            回答済み <span className="font-num font-semibold text-navy">{answered}</span> /{" "}
            <span className="font-num">{session.questionIds.length}</span> 問。番号を選ぶとその設問に移動します。
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto px-5 pb-4 sm:px-6">
          <ol className="grid grid-cols-5 gap-2 sm:grid-cols-8">
            {session.questionIds.map((id, i) => {
              const isAnswered = !!session.answers[id];
              const isFlagged = session.flagged.includes(id);
              const isCurrent = i === session.currentIndex;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onJump(i)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`問${i + 1}（${isAnswered ? "回答済み" : isFlagged ? "あとで回答" : "未回答"}）`}
                    className={cn(
                      "font-num relative grid h-12 w-full place-items-center rounded-lg border text-sm font-semibold transition-colors",
                      isAnswered ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-surface",
                      isFlagged && !isAnswered && "border-warn/60 bg-warn-50 text-warn",
                      isCurrent && "ring-2 ring-teal ring-offset-2",
                    )}
                  >
                    {i + 1}
                    {isFlagged && (
                      <Bookmark aria-hidden className="absolute right-1 top-1 size-3 fill-current" />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-navy" aria-hidden />
              回答済み
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-line" aria-hidden />
              未回答
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-warn/60 bg-warn-50" aria-hidden />
              あとで回答
            </li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
