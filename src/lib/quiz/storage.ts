import type { ChoiceKey } from "@/lib/types";
import { CHOICE_KEYS } from "@/lib/types";
import type { ModeId } from "./modes";
import { normalizeRespondent, type Respondent } from "./respondent";
import type { AnswerMap } from "./scoring";

const SCHEMA_VERSION = 1;

export interface QuizSession {
  v: number;
  editionId: string;
  mode: ModeId;
  questionIds: string[];
  answers: AnswerMap;
  /** 「あとで回答する」を付けた設問 */
  flagged: string[];
  currentIndex: number;
  startedAt: string;
  updatedAt: string;
}

export interface StoredResult {
  v: number;
  editionId: string;
  mode: ModeId;
  questionIds: string[];
  answers: AnswerMap;
  submittedAt: string;
  /** 記録の重複を防ぐための受付ID */
  submissionId?: string;
  /** 受験者情報を入力し、結果を表示できる状態になった日時 */
  unlockedAt?: string;
  /** スプレッドシートへの記録状況 */
  record?: "sent" | "failed";
}

export const sessionKey = (editionId: string) => `hr-law-quiz:${editionId}:session`;
export const resultKey = (editionId: string) => `hr-law-quiz:${editionId}:result`;
/** 次回の入力を省くための受験者情報（エディション共通） */
export const RESPONDENT_KEY = "hr-law-quiz:respondent";

/** 同一タブ内の変更を購読者へ知らせるイベント名（他タブの変更は "storage" イベントで届く） */
export const STORAGE_EVENT = "hr-law-quiz:storage";

function notify() {
  try {
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    /* noop */
  }
}

/** 生の保存文字列を返す（useSyncExternalStore のスナップショット用。値が同じなら同一参照になる） */
export function readRaw(key: string): string | null {
  if (!hasStorage()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** 保存内容の変更を購読する */
export function subscribeStorage(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(STORAGE_EVENT, onChange);
  };
}

function hasStorage() {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
}

function parse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 容量超過・プライベートモード等は無視（受験自体は継続可能）
  }
  notify();
}

function remove(key: string) {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* noop */
  }
  notify();
}

/** 既知の設問ID・選択肢キーのみを残す（データ更新後の不整合対策） */
function sanitizeAnswers(answers: unknown, validIds: Set<string>): AnswerMap {
  const out: AnswerMap = {};
  if (!answers || typeof answers !== "object") return out;
  for (const [id, v] of Object.entries(answers as Record<string, unknown>)) {
    if (validIds.has(id) && CHOICE_KEYS.includes(v as ChoiceKey)) out[id] = v as ChoiceKey;
  }
  return out;
}

export function loadSession(editionId: string, validIds: Set<string>): QuizSession | null {
  return parseSession(readRaw(sessionKey(editionId)), editionId, validIds);
}

export function parseSession(raw: string | null, editionId: string, validIds: Set<string>): QuizSession | null {
  const s = parse<QuizSession>(raw);
  if (!s || s.v !== SCHEMA_VERSION || s.editionId !== editionId) return null;
  const questionIds = Array.isArray(s.questionIds) ? s.questionIds.filter((id) => validIds.has(id)) : [];
  if (questionIds.length === 0) return null;
  return {
    ...s,
    questionIds,
    answers: sanitizeAnswers(s.answers, new Set(questionIds)),
    flagged: Array.isArray(s.flagged) ? s.flagged.filter((id) => questionIds.includes(id)) : [],
    currentIndex: Math.min(Math.max(0, Number(s.currentIndex) || 0), questionIds.length - 1),
  };
}

export function saveSession(session: QuizSession) {
  write(sessionKey(session.editionId), { ...session, updatedAt: new Date().toISOString() });
}

export function clearSession(editionId: string) {
  remove(sessionKey(editionId));
}

export function createSession(editionId: string, mode: ModeId, questionIds: string[]): QuizSession {
  const now = new Date().toISOString();
  const session: QuizSession = {
    v: SCHEMA_VERSION,
    editionId,
    mode,
    questionIds,
    answers: {},
    flagged: [],
    currentIndex: 0,
    startedAt: now,
    updatedAt: now,
  };
  saveSession(session);
  return session;
}

export function loadResult(editionId: string, validIds: Set<string>): StoredResult | null {
  return parseResult(readRaw(resultKey(editionId)), editionId, validIds);
}

export function parseResult(raw: string | null, editionId: string, validIds: Set<string>): StoredResult | null {
  const r = parse<StoredResult>(raw);
  if (!r || r.v !== SCHEMA_VERSION || r.editionId !== editionId) return null;
  const questionIds = Array.isArray(r.questionIds) ? r.questionIds.filter((id) => validIds.has(id)) : [];
  if (questionIds.length === 0) return null;
  return { ...r, questionIds, answers: sanitizeAnswers(r.answers, new Set(questionIds)) };
}

export function saveResult(editionId: string, session: QuizSession): StoredResult {
  const result: StoredResult = {
    v: SCHEMA_VERSION,
    editionId,
    mode: session.mode,
    questionIds: session.questionIds,
    answers: session.answers,
    submittedAt: new Date().toISOString(),
    submissionId: newId(),
  };
  write(resultKey(editionId), result);
  return result;
}

function newId(): string {
  // randomUUID は https / localhost 以外では使えない
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12).padEnd(10, "0")}`
  );
}

/** 保存済みの結果の一部を更新する。別の受験結果に置き換わっていたら何もしない */
export function updateResult(
  editionId: string,
  submittedAt: string,
  patch: Partial<Pick<StoredResult, "submissionId" | "unlockedAt" | "record">>,
) {
  const current = parse<StoredResult>(readRaw(resultKey(editionId)));
  if (!current || current.submittedAt !== submittedAt) return;
  write(resultKey(editionId), { ...current, ...patch });
}

export function loadRespondent(): Respondent {
  return normalizeRespondent(parse<Respondent>(readRaw(RESPONDENT_KEY)));
}

export function saveRespondent(r: Respondent) {
  write(RESPONDENT_KEY, r);
}

/** 旧バージョンで保存された結果には受付IDがないため、その場で補う */
export function ensureSubmissionId(editionId: string, result: StoredResult): string {
  if (result.submissionId) return result.submissionId;
  const submissionId = newId();
  updateResult(editionId, result.submittedAt, { submissionId });
  return submissionId;
}
