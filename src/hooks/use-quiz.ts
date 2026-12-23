"use client";

import { useMemo, useSyncExternalStore } from "react";
import { currentEdition } from "@/data";
import type { ChoiceKey, Question } from "@/lib/types";
import {
  clearSession,
  createSession,
  loadSession,
  parseResult,
  parseSession,
  readRaw,
  resultKey,
  saveResult,
  saveSession,
  sessionKey,
  subscribeStorage,
  type QuizSession,
  type StoredResult,
} from "@/lib/quiz/storage";
import type { ModeId } from "@/lib/quiz/modes";

const edition = currentEdition;
const validIds = new Set(edition.questions.map((q) => q.id));
const questionById = new Map(edition.questions.map((q) => [q.id, q]));

export function getQuestion(id: string): Question {
  const q = questionById.get(id);
  if (!q) throw new Error(`Unknown question: ${id}`);
  return q;
}

/**
 * localStorage の生文字列を購読する。
 * サーバー描画・ハイドレーション中は undefined（＝未読込）を返す。
 */
function useStorageRaw(key: string): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(
    subscribeStorage,
    () => readRaw(key),
    () => undefined,
  );
}

/** 受験中セッションを localStorage と同期して扱う */
export function useQuizSession() {
  const raw = useStorageRaw(sessionKey(edition.id));
  const ready = raw !== undefined;
  const session = useMemo(() => (raw ? parseSession(raw, edition.id, validIds) : null), [raw]);

  const actions = useMemo(() => {
    /** 常に保存済みの最新値に対して更新する（保存すると購読経由で再描画される） */
    const update = (fn: (s: QuizSession) => QuizSession) => {
      const current = loadSession(edition.id, validIds);
      if (current) saveSession(fn(current));
    };
    return {
      select(questionId: string, key: ChoiceKey) {
        update((s) => ({
          ...s,
          answers: { ...s.answers, [questionId]: key },
          flagged: s.flagged.filter((id) => id !== questionId),
        }));
      },
      goTo(index: number) {
        update((s) => ({ ...s, currentIndex: Math.min(Math.max(0, index), s.questionIds.length - 1) }));
      },
      /** あとで回答する：フラグを付けて次へ */
      markLater(questionId: string) {
        update((s) => ({
          ...s,
          flagged: s.flagged.includes(questionId) ? s.flagged : [...s.flagged, questionId],
          currentIndex: Math.min(s.currentIndex + 1, s.questionIds.length - 1),
        }));
      },
      unflag(questionId: string) {
        update((s) => ({ ...s, flagged: s.flagged.filter((id) => id !== questionId) }));
      },
      /** 提出：結果を保存しセッションを破棄 */
      submit(): StoredResult | null {
        const current = loadSession(edition.id, validIds);
        if (!current) return null;
        const r = saveResult(edition.id, current);
        clearSession(edition.id);
        return r;
      },
    };
  }, []);

  const answeredCount = session ? session.questionIds.filter((id) => session.answers[id]).length : 0;

  return { edition, session, ready, answeredCount, ...actions };
}

/** 新しいセッションを開始（既存の受験中データは上書き） */
export function startSession(mode: ModeId, questionIds: string[]) {
  return createSession(edition.id, mode, questionIds);
}

/** 提出済みの結果を購読する */
export function useStoredResult() {
  const raw = useStorageRaw(resultKey(edition.id));
  const result = useMemo(() => (raw ? parseResult(raw, edition.id, validIds) : null), [raw]);
  return { edition, result, ready: raw !== undefined };
}
