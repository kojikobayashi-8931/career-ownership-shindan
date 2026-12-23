export type RankId = "S" | "A" | "B" | "C" | "D";

export interface Rank {
  id: RankId;
  label: string;
  /** この正答率（%）以上で該当 */
  minRate: number;
  /** 結果画面に表示するひとことコメント */
  comment: string;
}

/** 理解度ランク基準（正答率ベース。受験モードにより設問数が異なるため得点では判定しない） */
export const RANKS: Rank[] = [
  { id: "S", label: "エキスパート", minRate: 90, comment: "最新の法改正を幅広く正確に理解しています。施行日や対象範囲を社内展開に活かしましょう。" },
  { id: "A", label: "高い理解度", minRate: 80, comment: "基本的な法改正への理解が進んでいます。不正解の分野を重点的に復習しましょう。" },
  { id: "B", label: "実務に必要な基礎知識を習得", minRate: 70, comment: "実務に必要な基礎知識は身についています。正答率の低い分野を中心に解説を確認しましょう。" },
  { id: "C", label: "一部の分野で知識の補強が必要", minRate: 60, comment: "一部の分野で理解が不十分です。復習すべき分野の解説と根拠資料を確認しましょう。" },
  { id: "D", label: "基礎知識からの復習を推奨", minRate: 0, comment: "まずは主要な法改正の概要から確認しましょう。解説と根拠資料で基礎を固めることをおすすめします。" },
];

export const RANK_DISCLAIMER =
  "理解度ランクは本テスト独自の学習目安であり、実務能力や法令遵守状況を保証するものではありません。";

/** @param rate 正答率（0〜100） */
export function getRank(rate: number): Rank {
  return RANKS.find((r) => rate >= r.minRate) ?? RANKS[RANKS.length - 1];
}

/** 復習推奨とする正答率のしきい値（ランクB未満） */
export const REVIEW_THRESHOLD = 70;
