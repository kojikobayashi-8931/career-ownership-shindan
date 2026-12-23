# キャリアオーナーシップ推進度診断 v2 — 切替・運用メモ

v1（現行版）はそのまま保持し、v2（新版）を並行実装しています。本番既定は v1 です。

## 1. バージョン切替（単一の設定）

切替は `index.html` 末尾の **バージョンルーター**（`DEFAULT_VERSION`）とURLパラメータで行います。
稼働するのは常に v1 / v2 のどちらか一方のJSのみです（二重初期化なし）。

| 見たい版 | 方法 |
|---|---|
| v1（現行・本番既定） | 通常どおりアクセス（例：`https://career-ownership-shindan.vercel.app/`） |
| v2 をプレビュー | URL末尾に `?v=2` を付ける（例：`...vercel.app/?v=2`） |
| v1 を明示 | `?v=1` |

### v2 を本番既定にするとき

`index.html` の次の1行だけを変更します。

```js
var DEFAULT_VERSION = 'v1'; // ← 'v2' に変更すると本番既定がv2になる
```

切り戻しは `'v1'` に戻すだけです（他ファイルの変更不要）。

## 2. ファイル構成（今回の追加・変更）

| ファイル | 種別 | 内容 |
|---|---|---|
| `js/v2.js` | 追加 | v2本体。設問・採点・境界・タイプ判定・コピー・フラグを `CONFIG` に集約 |
| `index.html` | 追記のみ | `#v2-root` とバージョンルーターを追加（v1のマークアップ・既存scriptは不変更） |
| `css/style.css` | 追記のみ | `.v2-*` クラスと `[data-cos-version]` 切替、印刷用（v2限定にスコープ） |
| `gas/Code_v2_migration.gs` | 追加・未デプロイ | v2データ保存の「追加型」移行案（既存シートは不変更） |
| `js/main.js` | **不変更** | v1本体。1バイトも変更していない |
| `gas/Code.gs` | **不変更** | v1用GAS |

## 3. 調整のしかた（設問・採点を後から変えやすい構造）

すべて `js/v2.js` 冒頭の `CONFIG` と直後の `TYPES` / `ACTIONS` で完結します。

- 設問を変える → `CONFIG.questions`（`id` / `domain` / `text`）
- 重み・境界を変える → `CONFIG.scoring` / `CONFIG.stages`
- 領域差ペア・しきい値 → `CONFIG.gapPairs` / `CONFIG.gapThreshold`
- タイプの境界・優先順 → `determineType()`（条件を上から順に適用）
- 30/60/90・最初の一手・CTA文言 → `ACTIONS`
- コピー（LP・結果の文言）→ `CONFIG.copy`

画面・PDF・見本はすべて同じ `computeScores()` の結果を使います（表示側で再計算しません）。

## 4. データ保存とメール（重要）

- 本タスクでは **本番DBへの書き込み・実メール送信・外部CRM登録を行いません**。
- `CONFIG.flags.submitEnabled = false`（既定）：v2回答は外部送信せず、検証用に `window.__cosV2LastPayload` に保持するのみ。
- `CONFIG.flags.reportDelivery = 'local-pdf'`（既定）：詳細レポートは画面から **詳細PDF** として取得。連絡先は収集せず、偽の送信成功は表示しません。
- メール送付方式（連絡先フォーム）に切り替えるには、下記のGAS移行を完了したうえで
  `submitEnabled = true` / `reportDelivery = 'email'` にします。

### GAS 追加型移行案（`gas/Code_v2_migration.gs`）

- 既存シート（v1）は触らず、同一スプレッドシートに **v2専用シート（タブ）** を新設して書き込みます。
- v2ペイロードは `questionSetVersion` / `scoringVersion` を含み、設問IDは E1〜D4（v1のQ1〜Q26とは別ID）。
- 新旧の平均値は混在させません。旧回答は旧定義のまま読み出せます。
- 手順の詳細と列定義は `gas/Code_v2_migration.gs` 内のコメントを参照。

## 5. 計測

- 実装イベント：`lp_view` / `diagnosis_start` / `question_view` / `diagnosis_complete` / `result_view` / `report_form_open` / `report_request_success` / `pdf_download_click` / `consult_click`。
- `diagnosis_start` は最初の設問表示、`diagnosis_complete` は採点成功時に各1回（戻る操作で重複しません）。
- 送信先：`window.dataLayer` があれば push、無ければ `window.__cosV2Events` に保持（ローカル検証可能）。
- 氏名・メール・会社・回答値・自由記述・個別結果は解析に送りません。

## 6. ローカル確認手順

1. 静的サーバを起動（`.claude/launch.json` の `career-diagnosis`、または `npx serve .` / `python3 -m http.server`）。
2. v1：`http://localhost:3000/` 、v2：`http://localhost:3000/?v=2`。
3. 採点ロジックの自動テスト：`node <scratchpad>/test_v2.js`（ケースA〜H＋境界値）。

## 7. 本番反映前の判断事項

- 採点基準・タイプ境界の妥当性（暫定仕様。標準化・統計検証は未実施）。
- 実測の所要時間（LPの「所要時間」は実測後に掲載）。
- v2データ保存を有効化するか（GAS移行の実施可否）。
- 連絡先取得の利用目的・同意文の最終確認。
- v1 LP に残る「客観的」「業界・規模別の傾向」等の訴求を扱うか（v2では未使用。v1側の文言変更は現行保護のため本タスクでは未変更）。
- 相談先以外のCTA（TALENVIAデモ等）の実URL設定（未設定のため現状は相談導線へ集約）。
