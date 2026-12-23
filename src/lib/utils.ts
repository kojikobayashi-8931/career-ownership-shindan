import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "2026-12-20" → "2026年12月20日" */
export function formatJpDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * 正答率を整数で表示する（四捨五入）。
 * ただし 89.7% → 90% のように、ランクや色分けの基準（10点刻み）を実際より上に見せる場合は切り捨てる。
 */
export function formatRate(rate: number) {
  const rounded = Math.round(rate);
  return String(rounded > rate && rounded % 10 === 0 ? Math.floor(rate) : rounded);
}
