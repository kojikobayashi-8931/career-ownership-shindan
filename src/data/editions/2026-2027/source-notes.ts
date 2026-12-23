import type { SourceDoc } from "@/lib/types";

/**
 * 根拠資料の補足（Excel にはない情報）。
 *
 * - locator: 資料のどこを見ればよいか
 * - page: PDF の先頭から数えたページ番号。リンクを開いたときにそのページを表示する
 * - title / url: Excel のリンクが切れた場合の差し替え先
 *
 * 配列の順番は Excel から抽出した sources と同じ。余った要素は補足資料として追加される。
 * 参照箇所は 2026年12月23日に各資料の本文で確認。
 */
export type SourceNote = Partial<SourceDoc>;

const GENGAKU_NOTICE = {
  // 令和8年7月31日付の通知（content/001731743.pdf）は掲載終了。令和8年12月22日付の改正通知に差し替え
  url: "https://www.mhlw.go.jp/content/001784990.pdf",
};
const GENGAKU_PAGE: SourceNote = {
  title: "厚生労働省：高額療養費制度を利用される皆さまへ",
  url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryouhoken/juuyou/kougakuiryou/index.html",
  note: "最新の通知・Q&Aの掲載ページ",
  locator: "「その他のお知らせ」の「標準報酬月額の特例措置について」",
  supplementary: true,
};

export const sourceNotes: Record<string, SourceNote[]> = {
  Q01: [{ locator: "「２．主な改正内容」の【２】人的資本開示に関する制度見直し" }],
  Q02: [{ page: 2, locator: "「従業員数101～300人の企業は」" }],
  Q03: [
    {
      // 宮城労働局のQ&A（002589798.pdf）は掲載終了。同じ内容を含む厚生労働省の資料に差し替え
      title: "厚生労働省：女性活躍推進法改正",
      url: "https://www.mhlw.go.jp/content/001668255.pdf",
      page: 2,
      locator: "Q「いつの期間の数値をいつまでに公表する必要があるのか」",
    },
  ],
  Q04: [{ page: 37, locator: "「治療と就業の両立支援の努力義務化」" }],
  Q05: [{ locator: "「２ 趣旨」と「４ 指針」" }],
  Q06: [{ page: 3, locator: "個人事業者等に対する安全衛生対策の推進" }],
  Q07: [{ page: 1, locator: "新旧の基準額の比較" }],
  Q08: [{ locator: "「令和8年度の支援金額（試算）」の（1）被用者保険" }],
  Q09: [{ page: 1, locator: "「兼任できる責任者」" }],
  Q10: [{ page: 1, locator: "「兼任できる期間」" }],
  Q11: [{ locator: "主な改正点の（２）外国籍求職者について" }],
  Q12: [{ page: 1, locator: "「第１ 概要」の２（１）・２（２）" }],
  Q13: [{ locator: "「具体例」の【例４－３】" }],
  Q14: [{ locator: "「具体例」の【例２－６】" }],
  Q15: [{ locator: "「具体例」の【例４－７】" }],
  Q16: [{ locator: "「具体例」の【例４－６】" }],
  Q17: [{ locator: "「具体例」の【例４－８】" }],
  Q18: [{ locator: "第4条（職業紹介の定義）と第36条（委託募集）" }],
  Q19: [{ locator: "「（参考）改正概要（令和８年10月１日施行版）」のPDF 1ページ" }],
  Q20: [{ locator: "（3）障害者の法定雇用率が引き上げられました" }],
  Q21: [{ locator: "「雇用・労働関係」の表の1番目" }],
  Q22: [{ locator: "「同一労働同一賃金ガイドライン等が改正されました！」" }],
  Q23: [{ locator: "ページ冒頭の説明と【これまでの加入要件】" }],
  Q24: [{ locator: "「令和８年４月源泉所得税の改正のあらまし」のPDF 1～3ページ" }],
  Q25: [{ locator: "「地方最低賃金審議会の答申のポイント」" }],
  Q26: [{ locator: "「iDeCo・企業型DC・国民年金基金の拠出限度額の引き上げ」" }],
  Q27: [{ ...GENGAKU_NOTICE, page: 8, locator: "改正後全文の「２ 内容」" }, GENGAKU_PAGE],
  Q28: [{ ...GENGAKU_NOTICE, page: 9, locator: "改正後全文の「（１）対象者」②" }, GENGAKU_PAGE],
  Q29: [{ locator: "「個人事業者等死傷病報告制度について」のリーフレット（PDF）1ページ" }],
  Q30: [{ locator: "「育成就労制度の概要」のPDF 2ページ" }],
  Q31: [{ locator: "「育成就労制度の概要」のPDF 2～3ページ" }],
  Q32: [{ page: 12, locator: "血清クレアチニン検査の追加" }],
  Q33: [{ page: 3, locator: "個人事業者等に対する安全衛生対策の推進" }],
  Q34: [{ page: 3, locator: "「２．労災保険給付請求権等の消滅時効期間の見直し」" }],
  Q35: [{ locator: "「第1 改正の要点」と「第2 改正省令の細部事項」" }],
  Q36: [{ locator: "「４．引上げ後の標準報酬月額の上限と引上げの効果」" }],
  Q37: [{ locator: "加入要件の「企業規模」" }],
  Q38: [{ locator: "加入要件の一覧と注記（※1～※4）" }],
  Q39: [{ locator: "資料No.1-1・No.1-2（労働時間法制の具体的課題）" }],
  Q40: [
    { locator: "ページ冒頭のお知らせ（50人未満の事業場への義務化）" },
    { locator: "「第2 雇用保険法の一部改正」の1" },
  ],
};

/** Excel から抽出した根拠資料に、補足（差し替え先・参照箇所）を重ねる */
export function applySourceNotes(sources: SourceDoc[], notes: SourceNote[] = []): SourceDoc[] {
  return Array.from({ length: Math.max(sources.length, notes.length) }, (_, i) => {
    const merged = { ...sources[i], ...notes[i] };
    if (!merged.title || !merged.url) throw new Error("根拠資料には title と url が必要です");
    return { ...merged, title: merged.title, url: merged.url };
  });
}
