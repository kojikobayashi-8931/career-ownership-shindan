import type { Edition, Question } from "@/lib/types";

/** 受験モードID: "all" | "group:<yearGroupId>" | "retry" */
export type ModeId = "all" | `group:${string}` | "retry";

export interface QuizMode {
  id: ModeId;
  title: string;
  scope: string;
  questionCount: number;
  /** 想定所要時間（分） */
  minutes: { min: number; max: number };
}

/** 1問あたり 22.5〜30 秒で想定所要時間を算出（40問で約15〜20分） */
export function estimateMinutes(count: number) {
  return {
    min: Math.max(1, Math.ceil((count * 22.5) / 60)),
    max: Math.max(1, Math.ceil((count * 30) / 60)),
  };
}

export function formatMinutes(m: { min: number; max: number }) {
  return m.min === m.max ? `約${m.min}分` : `約${m.min}〜${m.max}分`;
}

/** エディションの年度区分から受験モード一覧を生成（年度区分が増えても自動で追加される） */
export function getModes(edition: Edition): QuizMode[] {
  const all = edition.questions.length;
  return [
    {
      id: "all",
      title: "総合テスト",
      scope: edition.allScope,
      questionCount: all,
      minutes: estimateMinutes(all),
    },
    ...edition.yearGroups.map<QuizMode>((g) => {
      const n = edition.questions.filter((q) => q.yearGroupId === g.id).length;
      return {
        id: `group:${g.id}`,
        title: g.modeTitle,
        scope: g.scope,
        questionCount: n,
        minutes: estimateMinutes(n),
      };
    }),
  ];
}

export function getModeTitle(edition: Edition, mode: ModeId): string {
  if (mode === "retry") return "間違えた問題の再受験";
  return getModes(edition).find((m) => m.id === mode)?.title ?? "テスト";
}

/** モードに対応する設問IDを出題順（設問番号順）で返す */
export function questionIdsForMode(edition: Edition, mode: Exclude<ModeId, "retry">): string[] {
  const qs: Question[] =
    mode === "all"
      ? edition.questions
      : edition.questions.filter((q) => `group:${q.yearGroupId}` === mode);
  return [...qs].sort((a, b) => a.number - b.number).map((q) => q.id);
}

export function isModeId(v: string): v is Exclude<ModeId, "retry"> {
  return v === "all" || v.startsWith("group:");
}
