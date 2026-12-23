/** 選択肢キー（4択） */
export const CHOICE_KEYS = ["A", "B", "C", "D"] as const;
export type ChoiceKey = (typeof CHOICE_KEYS)[number];

export interface Choice {
  key: ChoiceKey;
  text: string;
}

export interface SourceDoc {
  /** 根拠資料名（Excel表示文字列） */
  title: string;
  /** ハイパーリンクの実際のリンク先 */
  url: string;
  /** 補足資料の説明（任意） */
  note?: string;
  supplementary?: boolean;
  /** 資料のどこを見ればよいか（見出しなど） */
  locator?: string;
  /** PDFの先頭から数えたページ番号 */
  page?: number;
}

/**
 * 制度の確定状況。
 * - enforced: 情報基準日時点で施行済み
 * - scheduled: 施行日が法令等で確定している（施行予定）
 * - under_review: 審議中・未確定（施行が確定していない）
 */
export type LawStatus = "enforced" | "scheduled" | "under_review";

/** Excelから抽出された設問（生データ） */
export interface RawQuestion {
  id: string;
  number: number;
  year: number;
  category: string;
  question: string;
  choices: Choice[];
  answer: ChoiceKey;
  explanation: string;
  sources: SourceDoc[];
}

/** UIで扱う設問（エディション設定で補完済み） */
export interface Question extends RawQuestion {
  yearGroupId: string;
  lawStatus: LawStatus;
}

/** 対象年度の区分（例：2026年 / 2027年以降） */
/** 年度の干支（画面の印に使う） */
export interface Zodiac {
  /** 例：午 */
  char: string;
  /** 例：うま */
  reading: string;
  tone: "navy" | "teal";
}

export interface YearGroup {
  id: string;
  /** 短いラベル（バッジ等） */
  label: string;
  /** 結果画面での表示名（例：2026年の振り返り） */
  longLabel: string;
  /** 受験モード名 */
  modeTitle: string;
  /** 出題範囲の説明 */
  scope: string;
  /** このグループに含まれる設問の year 値 */
  years: number[];
  /** グループの既定の確定状況 */
  defaultLawStatus: LawStatus;
  /** その年の干支。省略すると印を表示しない */
  zodiac?: Zodiac;
}

/** 法改正テストの版（2026-2027年版、2027-2028年版…） */
export interface Edition {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  /** 情報基準日（ISO 8601） */
  baseDate: string;
  /** 元データのファイル名 */
  dataSource: string;
  yearGroups: YearGroup[];
  /** 総合テストの出題範囲説明 */
  allScope: string;
  questions: Question[];
}
