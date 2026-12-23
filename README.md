# 2026-2027年 人事・採用・労務 法改正理解度テスト

全40問・4択のWebテスト。回答後に得点・理解度ランク・年度別／カテゴリ別正答率・解説と根拠資料を確認できます。ログイン不要で、回答状況はブラウザの localStorage に保存されます。結果の表示には会社名・会社のメールアドレス・氏名の入力が必要で、受験結果は Google スプレッドシートに記録されます。

## 技術スタック

Next.js 16（App Router・Turbopack）/ TypeScript / Tailwind CSS v4 / shadcn/ui 方式のUIコンポーネント（Radix UI）/ Recharts / Lucide Icons

## コマンド

```bash
npm install
npm run dev        # 開発サーバー http://localhost:3000
npm run build      # 本番ビルド
npm run typecheck  # TypeScript チェック
npm run lint       # ESLint（eslint .）
npm test           # データ・採点・保存ロジックの検証（Excel 再抽出との一致確認を含む）
npm run extract    # Excel → questions.json を再生成（python3 + openpyxl が必要）
```

## 画面

| パス | 画面 |
|---|---|
| `/` | トップ |
| `/modes` | テストモード選択（総合40問／2026年26問／2027年以降14問） |
| `/test` | テスト回答（1問1画面、選択すると自動で次へ、設問一覧、あとで回答、途中保存・再開） |
| `/review` | 回答確認（未回答があれば確認ダイアログ） |
| `/result` | 受験者情報の入力 → テスト結果（得点リング、ランク、年度別・カテゴリ別、復習すべき分野） |
| `/answers` | 解答・解説（正誤・年度・カテゴリで絞り込み、`?category=` `?status=` 対応） |

## ディレクトリ構成

```
gas/Code.gs                   受験結果を記録する Apps Script（スプレッドシート側に貼り付ける）
docs/spreadsheet-setup.md     スプレッドシート連携の設定手順
scripts/
  extract_questions.py        Excel → JSON 抽出（ハイパーリンクの実URLを取得、整合性チェック付き）
  verify.ts                   品質確認テスト
src/
  data/
    index.ts                  エディション登録（CURRENT_EDITION_ID）
    editions/2026-2027/
      questions.json          Excel から生成した設問データ（手で編集しない）
      source-notes.ts         根拠資料の参照箇所と、リンク切れ時の差し替え先
      index.ts                年度区分・情報基準日・制度の確定状況などのメタ情報
  lib/
    types.ts                  データ型
    quiz/modes.ts             受験モード（年度区分から自動生成）
    quiz/scoring.ts           採点・年度別／カテゴリ別集計（UI非依存の純粋関数）
    quiz/rank.ts              理解度ランク（正答率ベース）
    quiz/storage.ts           localStorage 保存・復元
    quiz/respondent.ts        受験者情報の検証（フリーメールの除外リストもここ）
    server/result-record.ts   送信データの検証・再採点・記録する列の定義
  hooks/use-quiz.ts           セッション管理フック
  components/ui/              汎用UI（Button, Card, Badge, Progress, Dialog）
  assets/ogp.png              SNSシェア用の画像（1200×630）
  components/home/            トップのヒーロー（年末年始の文言は hero.tsx の COPY で管理）
  components/quiz/            回答系コンポーネント
  components/result/          結果・解説系コンポーネント
  app/                        各画面・メタデータ・OGP・sitemap・robots
```

## スプレッドシートへの記録

ブラウザ → `/api/results`（サーバーで検証・再採点）→ Apps Script → スプレッドシート の順に送ります。設定手順は [docs/spreadsheet-setup.md](docs/spreadsheet-setup.md) を参照してください。

| 環境変数 | 内容 |
|---|---|
| `SHEETS_WEBHOOK_URL` | Apps Script のウェブアプリURL（`…/exec`） |
| `SHEETS_WEBHOOK_SECRET` | `setup` の実行ログに表示される合言葉 |

どちらも GitHub には載せず、Vercel にだけ設定します。未設定や通信エラーのときも受験者は結果を見られ、画面に「再送信する」が表示されます。

## 設問データの更新

1. Excel（`問題`・`正解・解説` シート）を差し替える
2. `npm run extract` を実行（40問・4択・正解A〜D・正解文言の一致・URLの有無を検査し、不整合があれば失敗します）
3. `npm test` で確認

### 制度の確定状況

各設問は `lawStatus` を持ちます（`enforced` 施行済み／`scheduled` 施行予定／`under_review` 審議中・未確定）。
年度区分ごとの既定値と、設問ごとの上書き（例：Q39 は審議中）を `src/data/editions/2026-2027/index.ts` で管理し、解説画面にバッジ表示します（回答中は表示しません）。

## 2028年版・2029年版の追加

1. `src/data/editions/2027-2028/` を作成し、`questions.json`（抽出スクリプトで生成）と `index.ts`（年度区分・情報基準日など）を用意
2. `src/data/index.ts` の `editions` に登録し、`CURRENT_EDITION_ID` を切り替え

年度区分に `zodiac`（干支の文字・読み・色）を指定すると、トップ・受験モード・結果画面に印が表示されます。

年度区分（`yearGroups`）を増やすと、受験モード・年度別集計・フィルタは自動で追加されます。localStorage のキーはエディションIDごとに分かれています。

## Vercel へのデプロイ

1. このフォルダを GitHub リポジトリに push
2. Vercel で「Add New Project」→ リポジトリを選択（Framework: Next.js は自動検出、設定変更不要）
3. 独自ドメインを使う場合は環境変数 `NEXT_PUBLIC_SITE_URL`（例：`https://example.com`）を設定。未設定時は Vercel の本番URLが OGP・canonical・sitemap に使われます

または Vercel CLI：`npx vercel`（プレビュー）→ `npx vercel --prod`（本番）
