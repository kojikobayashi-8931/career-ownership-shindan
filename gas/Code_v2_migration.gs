/**
 * ============================================================
 *  v2 データ保存 — 追加型 移行案（未デプロイ・参考実装）
 * ------------------------------------------------------------
 *  目的：
 *   - 既存シート（v1）には一切触れず、同一スプレッドシートに
 *     v2専用シート（タブ）を新設して v2 回答を保存する。
 *   - 設問IDは E1〜D4（v1の Q1〜Q26 とは別ID）。
 *   - 新旧の平均値は混在させない。旧回答は旧定義のまま維持。
 *
 *  使い方（本番反映を判断したときに実施）：
 *   1. 既存の Code.gs はそのまま残す（v1用）。
 *   2. この関数群を Code.gs に統合するか、別デプロイにする。
 *   3. doPost で payload.questionSetVersion === 'v2' のとき
 *      handleV2Complete() に振り分ける（下の doPostRouterExample 参照）。
 *   4. フロント側（js/v2.js）の CONFIG.flags を
 *      submitEnabled=true にし、送信先URL/トークンを設定する。
 *
 *  注意：本ファイルは参考実装。現状は呼び出されない。
 *       既存データの削除・上書きは行わない設計。
 * ============================================================
 */

// v2専用シート名（既存 "シート1" とは別タブ）
var V2_SHEET_NAME = 'v2_responses';

// v2トークン（フロントと一致させる。本番では別管理推奨）
var V2_SHARED_TOKEN = 'nodia-cos-2026-Kx7mPq3Z';

// v2のヘッダー（列定義）。設問IDは E1〜D4。
var V2_HEADERS = [
  'timestamp', 'sessionId', 'questionSetVersion', 'scoringVersion',
  'industry', 'size', 'jobRole',
  'totalScore', 'stage', 'type', 'numericTotal',
  // 領域点（保留は空欄）
  'score_E', 'score_S', 'score_C', 'score_M', 'score_A', 'score_D',
  // 24設問の生回答（1〜6 または 'dk'）
  'E1', 'E2', 'E3', 'E4',
  'S1', 'S2', 'S3', 'S4',
  'C1', 'C2', 'C3', 'C4',
  'M1', 'M2', 'M3', 'M4',
  'A1', 'A2', 'A3', 'A4',
  'D1', 'D2', 'D3', 'D4',
  // 任意の追加質問・参考データ（JSON文字列でまとめて保存）
  'extraJson', 'refDataJson',
  // 連絡先（メール方式を使う場合のみ・共有用PDFには入れない）
  'company', 'name', 'email', 'optin',
];

/** v2シートを取得（なければ作成してヘッダーを書く）。既存シートは触らない。 */
function getV2Sheet_() {
  // Code.gs と同じく ID 指定で開く（スタンドアロン型でも動くようにする）。
  // SPREADSHEET_ID は Code.gs で定義済みのグローバル定数を共用する。
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sh = ss.getSheetByName(V2_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(V2_SHEET_NAME);
    sh.getRange(1, 1, 1, V2_HEADERS.length).setValues([V2_HEADERS]);
  }
  return sh;
}

/** セル先頭の数式インジェクションを無効化（既存 sanitize と同方針） */
function v2Sanitize_(v) {
  if (v === null || v === undefined) return '';
  var s = String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  if (s.length > 500) s = s.slice(0, 500);
  return s;
}

/** v2完了データを1行追記する */
function handleV2Complete_(data) {
  var sh = getV2Sheet_();
  var a = data.answers || {};
  var ds = data.domainScores || {};
  var row = [
    new Date().toISOString(),
    v2Sanitize_(data.sessionId),
    v2Sanitize_(data.questionSetVersion || 'v2'),
    v2Sanitize_(data.scoringVersion || 'v2'),
    v2Sanitize_((data.attr || {}).industry),
    v2Sanitize_((data.attr || {}).size),
    v2Sanitize_((data.attr || {}).jobRole),
    v2Sanitize_(data.totalScore),
    v2Sanitize_(data.stage),
    v2Sanitize_(data.type),
    v2Sanitize_(data.numericTotal),
    v2Sanitize_(ds.E), v2Sanitize_(ds.S), v2Sanitize_(ds.C),
    v2Sanitize_(ds.M), v2Sanitize_(ds.A), v2Sanitize_(ds.D),
    v2Sanitize_(a.E1), v2Sanitize_(a.E2), v2Sanitize_(a.E3), v2Sanitize_(a.E4),
    v2Sanitize_(a.S1), v2Sanitize_(a.S2), v2Sanitize_(a.S3), v2Sanitize_(a.S4),
    v2Sanitize_(a.C1), v2Sanitize_(a.C2), v2Sanitize_(a.C3), v2Sanitize_(a.C4),
    v2Sanitize_(a.M1), v2Sanitize_(a.M2), v2Sanitize_(a.M3), v2Sanitize_(a.M4),
    v2Sanitize_(a.A1), v2Sanitize_(a.A2), v2Sanitize_(a.A3), v2Sanitize_(a.A4),
    v2Sanitize_(a.D1), v2Sanitize_(a.D2), v2Sanitize_(a.D3), v2Sanitize_(a.D4),
    v2Sanitize_(JSON.stringify(data.extra || {})),
    v2Sanitize_(JSON.stringify(data.refData || {})),
    v2Sanitize_((data.contact || {}).company),
    v2Sanitize_((data.contact || {}).name),
    v2Sanitize_((data.contact || {}).email),
    v2Sanitize_((data.contact || {}).optin),
  ];
  sh.appendRow(row);
  return { result: 'ok', sheet: V2_SHEET_NAME };
}

/**
 * doPost にv2分岐を足す例（既存の doPost を置き換えず、この分岐を追加する）：
 *
 * function doPost(e) {
 *   var data = JSON.parse(e.postData.contents);
 *   if (data.questionSetVersion === 'v2') {
 *     if (data.token !== V2_SHARED_TOKEN) return jsonOut({result:'error', message:'token'});
 *     return jsonOut(handleV2Complete_(data));
 *   }
 *   // ...ここから下は既存v1の処理（変更しない）...
 * }
 *
 * 検証手順：
 *   1. テスト用スプレッドシートで getV2Sheet_() を実行 → v2_responses タブが作られる。
 *   2. handleV2Complete_({...サンプルpayload...}) を実行 → 1行追記される。
 *   3. 既存 "シート1"（v1）が変化していないことを確認。
 */
