import { applySourceNotes, sourceNotes } from "./source-notes";
import type { Edition, LawStatus, RawQuestion, YearGroup } from "@/lib/types";
import raw from "./questions.json";

/**
 * 2026-2027年版の定義。
 * 設問本体（questions.json）は Excel から `npm run extract` で生成し、手で編集しない。
 * ここでは年度区分・情報基準日・制度の確定状況などのメタ情報だけを管理する。
 */

const yearGroups: YearGroup[] = [
  {
    id: "2026",
    label: "2026年",
    longLabel: "2026年の振り返り",
    modeTitle: "2026年振り返りテスト",
    scope:
      "2026年に施行・開始された人的資本開示、女性活躍推進、職業紹介・RPO、社会保険、ハラスメント等の改正",
    years: [2026],
    defaultLawStatus: "enforced",
    zodiac: { char: "午", reading: "うま", tone: "navy" },
  },
  {
    id: "2027",
    label: "2027年以降",
    longLabel: "2027年以降の法改正",
    modeTitle: "2027年以降の法改正テスト",
    scope:
      "2027年以降に施行予定の育成就労、社会保険適用拡大、健康診断項目、安全衛生のほか、審議中の制度や2028年施行への準備",
    years: [2027],
    defaultLawStatus: "scheduled",
    zodiac: { char: "未", reading: "ひつじ", tone: "teal" },
  },
];

/**
 * 設問ごとの確定状況の上書き。
 * 年度区分の既定値と異なるもの（審議中の制度など）だけを記載する。
 */
const lawStatusOverrides: Record<string, LawStatus> = {
  // 労働基準法制の見直し（勤務間インターバル・つながらない権利等）は審議段階
  Q39: "under_review",
};

const rawQuestions = raw.questions as RawQuestion[];

function resolveGroup(year: number): YearGroup {
  const g = yearGroups.find((y) => y.years.includes(year));
  if (!g) throw new Error(`year ${year} はどの年度区分にも属していません`);
  return g;
}

export const edition2026_2027: Edition = {
  id: "2026-2027",
  title: "2026-2027年 人事・採用・労務 法改正理解度テスト",
  shortTitle: "法改正理解度テスト 2026-2027",
  subtitle: "あなたは最新の人事・採用・労務関連の法改正をどこまで理解していますか？",
  description:
    "2026年の人事・採用・労務関連の法改正の振り返りと、2027年以降に押さえておくべき制度改正を全40問・4択で確認できる理解度テスト。回答後に得点と解説、根拠資料を確認できます。",
  baseDate: "2026-12-20",
  dataSource: raw.source,
  yearGroups,
  allScope: "2026年の振り返りと2027年以降の法改正をすべて出題",
  questions: rawQuestions.map((q) => {
    const group = resolveGroup(q.year);
    return {
      ...q,
      sources: applySourceNotes(q.sources, sourceNotes[q.id]),
      yearGroupId: group.id,
      lawStatus: lawStatusOverrides[q.id] ?? group.defaultLawStatus,
    };
  }),
};
