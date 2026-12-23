"use client";

import { Check } from "lucide-react";
import type { Choice } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ChoiceCardProps {
  choice: Choice;
  selected: boolean;
  onSelect: () => void;
  tabIndex?: number;
}

/** 回答用の選択肢カード（ラジオボタンとして振る舞う） */
export function ChoiceCard({ choice, selected, onSelect, tabIndex }: ChoiceCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={tabIndex}
      onClick={onSelect}
      className={cn(
        "flex min-h-16 w-full items-start gap-3.5 rounded-xl border-2 px-4 py-3.5 text-left transition-colors sm:items-center sm:px-5 sm:py-4",
        selected
          ? "border-teal bg-teal-50 text-navy"
          : "border-line bg-white hover:border-teal/50 hover:bg-surface active:bg-surface",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "font-num grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold transition-colors",
          selected ? "border-teal bg-teal text-white" : "border-line bg-white text-muted",
        )}
      >
        {selected ? <Check className="size-4" strokeWidth={3} /> : choice.key}
      </span>
      <span className="flex-1 pt-1 text-[15px] leading-relaxed sm:pt-0 sm:text-base">
        <span className="sr-only">{choice.key}. </span>
        {choice.text}
      </span>
    </button>
  );
}
