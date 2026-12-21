/* ============================================================
   NODIA キャリアオーナーシップ推進度診断 v2
   ------------------------------------------------------------
   - 本ファイルは v2 専用。v1（main.js）には一切依存しない。
   - 設問・採点・境界・タイプ判定・コピーはすべて CONFIG に集約し、
     後から変更しやすい構造にしている。
   - 画面は #v2-root 配下に JS で描画する。
   - 本番DBへの書き込み・実メール送信は行わない（フラグで制御）。
   ============================================================ */
(function () {
  'use strict';

  /* ============================================================
     1. 設定（ここだけ変えれば挙動を調整できる）
  ============================================================ */
  const CONFIG = {
    // バージョン識別子（設問・採点それぞれに付与）
    questionSetVersion: 'v2',
    scoringVersion: 'v2',

    // 機能フラグ
    flags: {
      // v2回答データの外部送信。本番公開（A）に伴いON。疎通確認は2026-12-15に成功済み。
      // ※localプレビューで最後まで回答すると本番v2_responsesへ書き込まれる点に注意。
      submitEnabled: true,
      // 詳細レポートの受け取り方式: 'local-pdf'（画面取得）/ 'email'（要GAS整備）
      reportDelivery: 'local-pdf',
      // 計測イベントの送信先。dataLayer があれば push、無ければローカル保持。
      analyticsEnabled: true,
    },

    // 既存の相談先（本番稼働中の確認済みURL）
    consultUrl: 'https://nodia.co.jp/contact.html',
    privacyUrl: 'https://nodia.co.jp/privacy.html',

    // v2回答の保存先（GAS WebアプリのURL）。
    // null の間は submitEnabled に関わらず送信しない（安全側）。
    // 本番反映時に、デプロイした v2 用 GAS の /exec URL をここに設定する。
    gasEndpointV2: 'https://script.google.com/macros/s/AKfycbxfwggSq-hS-9qFLbPZ9tFkILZi8xVLNVg6R-nIW8BVzDKPd51y-7-lS5fAek0dKy_d/exec',
    // GAS 側 V2_SHARED_TOKEN と一致させる（静的サイトのため値は公開される点に留意）
    sharedToken: 'nodia-cos-2026-Kx7mPq3Z',
    // 実在が確認できないデモ/レポート見本URLは null のまま（相談導線に集約）
    talenviaDemoUrl: null,

    // 6領域の定義（設問表の順＝E・S・C・M・A・D）
    domains: [
      { key: 'E', label: '経営方針' },
      { key: 'S', label: '制度・機会' },
      { key: 'C', label: '組織風土' },
      { key: 'M', label: '管理職支援' },
      { key: 'A', label: '社員の自律行動' },
      { key: 'D', label: '可視化・効果検証' },
    ],

    // 24設問マスタ（領域ごとに4問）
    questions: [
      { id: 'E1', domain: 'E', text: '経営層は、社員が自らキャリアを考える必要性を全社に発信している。' },
      { id: 'E2', domain: 'E', text: '人材戦略に、社員のキャリア自律を支援する方針が明記されている。' },
      { id: 'E3', domain: 'E', text: 'キャリア自律支援のための予算が確保されている。' },
      { id: 'E4', domain: 'E', text: '経営会議などで、キャリア自律支援の進捗を確認している。' },
      { id: 'S1', domain: 'S', text: '社員が自ら希望する仕事に手を挙げられる仕組みがある。' },
      { id: 'S2', domain: 'S', text: '社員が自分で選んだ学習に会社の支援を利用できる。' },
      { id: 'S3', domain: 'S', text: '社員が定期的にキャリアについて相談できる面談の仕組みがある。' },
      { id: 'S4', domain: 'S', text: '社員が社内の仕事に必要なスキルを調べられる。' },
      { id: 'C1', domain: 'C', text: '社員が現在の部署と異なる仕事への希望を安心して話せる。' },
      { id: 'C2', domain: 'C', text: '新しい役割への挑戦がうまくいかなかった場合も、再挑戦の機会がある。' },
      { id: 'C3', domain: 'C', text: '部署を越えてキャリアの経験談を共有する機会がある。' },
      { id: 'C4', domain: 'C', text: '社員が今後のキャリアに迷っていることを職場で相談できる。' },
      { id: 'M1', domain: 'M', text: '管理職は業務進捗とは別に、部下が将来経験したい仕事について話を聞いている。' },
      { id: 'M2', domain: 'M', text: '管理職は部下のキャリア希望を育成計画に反映している。' },
      { id: 'M3', domain: 'M', text: '管理職は部下が他部署の仕事に挑戦することを後押ししている。' },
      { id: 'M4', domain: 'M', text: '管理職は前回のキャリア面談で決めた行動を部下と振り返っている。' },
      { id: 'A1', domain: 'A', text: '社員は自身の強みを具体的な仕事の経験に基づいて説明している。' },
      { id: 'A2', domain: 'A', text: '社員は今後経験したい仕事を自分から周囲に伝えている。' },
      { id: 'A3', domain: 'A', text: '社員はキャリア面談で自分が次に取り組む行動を自ら決めている。' },
      { id: 'A4', domain: 'A', text: '社員は自分で選んだ成長のための行動を実行している。' },
      { id: 'D1', domain: 'D', text: '人事は社員のキャリア意向の変化を継続的に把握している。' },
      { id: 'D2', domain: 'D', text: '人事はキャリア面談後に社員が実際に行動したかを把握している。' },
      { id: 'D3', domain: 'D', text: '人事は部署ごとのキャリア支援の実施状況を比較している。' },
      { id: 'D4', domain: 'D', text: '人事はキャリア支援施策の効果を確認して施策を見直している。' },
    ],

    // 6段階の選択肢（1〜6）＋別枠「把握していない」
    scaleOptions: [
      { value: 1, label: '全く当てはまらない' },
      { value: 2, label: 'ほとんど当てはまらない' },
      { value: 3, label: 'あまり当てはまらない' },
      { value: 4, label: 'やや当てはまる' },
      { value: 5, label: 'かなり当てはまる' },
      { value: 6, label: '非常に当てはまる' },
    ],
    dontKnowValue: 'dk', // 「把握していない」を表す内部値

    // 採点パラメータ
    scoring: {
      // スコア = (回答値 − base) × step
      base: 1,
      step: 20,
      // 領域が「有効」と見なされる最小の数値回答数
      minNumericForValid: 3,
      questionsPerDomain: 4,
      totalQuestions: 24,
    },

    // ステージ境界（表示総合点で判定）
    stages: [
      { level: 1, name: '未着手期', min: 0, max: 19 },
      { level: 2, name: '構想期', min: 20, max: 39 },
      { level: 3, name: '整備期', min: 40, max: 59 },
      { level: 4, name: '実践期', min: 60, max: 79 },
      { level: 5, name: '定着期', min: 80, max: 100 },
    ],

    // 領域差分析の候補ペア（first − second）。記載順＝同点時の優先順。
    gapPairs: [
      { a: 'S', b: 'M', label: '制度と現場支援' },
      { a: 'S', b: 'A', label: '制度と社員行動' },
      { a: 'E', b: 'M', label: '方針と現場支援' },
      { a: 'M', b: 'A', label: '支援と社員行動' },
      { a: 'S', b: 'D', label: '制度と検証' },
      { a: 'M', b: 'S', label: '現場支援と仕組み' },
    ],
    gapThreshold: 20, // この差（pt）以上を候補とする
    gapMaxShown: 2,

    // 担当業務（v2は1段選択。旧4階層の必須制約は外す）
    jobRoles: [
      '経営・役員', '人事責任者', '人事企画', '人材開発',
      'タレントマネジメント', 'HRBP', '組織開発', '現場管理職', 'その他',
    ],

    // 業界・従業員規模（既存区分を踏襲）
    industries: [
      'IT・テクノロジー', '製造業', '金融・保険', '医療・ヘルスケア', '小売・流通',
      '不動産・建設', '教育', 'サービス業', 'コンサルティング', '公共・行政', 'その他',
    ],
    sizes: [
      '100名未満', '100〜299名', '300〜499名', '500〜999名',
      '1,000〜2,999名', '3,000〜9,999名', '10,000名以上',
    ],

    // 詳細レポート取得後に任意で聞く設問（診断点には影響しない）
    extraQuestions: {
      issues: { // 主な課題（複数選択）
        label: '主な課題（任意・複数選択可）',
        multiple: true,
        options: ['面談の形骸化', '支援のばらつき', '意向把握', '配置活用', '効果検証', 'その他'],
      },
      measures: { // 実施施策（複数選択）
        label: '実施中の施策（任意・複数選択可）',
        multiple: true,
        options: ['研修', '面談', '1on1', '公募', '自己申告', 'AI活用', 'その他'],
      },
      consideration: { // 検討状況（単一選択）
        label: '現在の検討状況（任意）',
        multiple: false,
        options: ['情報収集', '課題整理', '来期検討', '今期改善', 'サービス比較'],
      },
    },

    // 参考データ6組（任意・折りたたみ）。対象期間と分母を明記。
    referenceData: [
      {
        id: 'ref1', title: '1on1の実施状況',
        fields: [
          { id: 'ref1_freq', label: '1on1の実施頻度', type: 'select',
            options: ['週1回以上', '月2〜3回', '月1回', '四半期に1回程度', '実施していない'] },
          { id: 'ref1_rate', label: '1on1の実施率（対象社員に占める割合）', type: 'percent', unit: '%' },
        ],
      },
      {
        id: 'ref2', title: '社内公募・手挙げ制度の利用状況（直近1年間）',
        fields: [
          { id: 'ref2_recruit', label: '社内公募制度の応募率（全社員に対する割合）', type: 'percent', unit: '%' },
          { id: 'ref2_apply', label: '社内異動・手挙げ制度の利用率（全社員に対する割合）', type: 'percent', unit: '%' },
        ],
      },
      {
        id: 'ref3', title: '研修・学習プログラムの受講状況（直近1年間）',
        fields: [
          { id: 'ref3_rate', label: '研修・学習プログラムの受講率（全社員に対する割合）', type: 'percent', unit: '%' },
        ],
      },
      {
        id: 'ref4', title: 'キャリア面談の実施状況（直近1年間）',
        fields: [
          { id: 'ref4_rate', label: 'キャリア面談の実施率（年1回以上実施された社員の割合）', type: 'percent', unit: '%' },
        ],
      },
      {
        id: 'ref5', title: '副業・兼業の利用状況（直近1年間）',
        fields: [
          { id: 'ref5_count', label: '副業・兼業の申請者数', type: 'count', unit: '人' },
          { id: 'ref5_rate', label: '副業・兼業の利用率（全社員に対する割合）', type: 'percent', unit: '%' },
        ],
      },
      {
        id: 'ref6', title: 'エンゲージメント・離職率（直近）',
        fields: [
          { id: 'ref6_eng', label: 'エンゲージメントサーベイのスコア', type: 'count', unit: '点',
            note: '利用中のサーベイの基準に従った数値。尺度が異なるため他社と直接比較はできません。' },
          { id: 'ref6_turnover', label: '離職率（直近1年間）', type: 'percent', unit: '%' },
        ],
      },
    ],

    // コピー
    copy: {
      audience: '人事・HRBP向け｜無料',
      serviceName: 'キャリアオーナーシップ推進度診断',
      // ファーストビュー（HTML/CSSで構築）
      heroMainTitle: 'キャリアオーナーシップ推進度診断',
      heroSubtitle: '自社のキャリア自律支援の現在地を可視化する。',
      heroDescription: '経営方針・制度・職場の支援・社員の行動など6つの観点から、自社の強みと課題を明らかにし、次に取り組むべきアクションを導き出します。',
      // 旧コピー（互換のため保持）
      heroTitle: 'キャリア面談や研修は、社員の次の行動につながっていますか？',
      heroLead: '経営方針、制度、職場の支援、社員の行動など6つの観点から、自社の強みと、最初に見直したいポイントがわかります。',
      ctaMain: '無料で自社の推進度を診断する',
      ctaNote: '全24問・約5分。結果の表示前に連絡先をご入力いただきます。',
      questionIntro: '直近1年間の自社全体の状況をお答えください。一部の部署の事例だけでは判断できない場合は「把握していない」を選べます。これは組織の自己点検であり、社員個人を評価するものではありません。',
      resultDisclaimer: '回答者から見た組織の傾向です。現場の声や実績と照らし合わせてください。',
      provisionalNote: 'この結果はプレビュー用の暫定仕様に基づく目安です（標準化・統計検証済みではありません）。',
      consultCta: '診断結果をもとに改善策を相談する',
    },
  };

  // タイプ判定の表示名・説明テンプレート
  const TYPES = {
    settled:   { name: '組織定着型' },
    interview: { name: '面談後の行動に課題がある型' },
    systemLed: { name: '制度先行型' },
    visionLed: { name: '理念先行型' },
    supportToAction: { name: '支援から行動への移行に課題がある型' },
    verification: { name: '効果検証に課題がある型' },
    fieldLed:  { name: '現場先行型' },
    flat:      { name: '観点ごとの差は小さめ' },
  };

  // 課題別アクション表（30/60/90日 ＋ 最初の一手 ＋ CTA ラベル）
  // key: 領域キー E/S/C/M/A/D、特殊キー interview（面談後）/ settled（定着）
  const ACTIONS = {
    E: {
      firstStep: '経営と人事で「なぜキャリア自律を支援するのか」の目的をすり合わせ、短い言葉にしてみましょう。',
      d30: '経営と人事で目的を言語化', d60: '対象部門と責任者を決定', d90: '進捗レビュー実施の有無',
      ctaLabel: '経営向け要約を印刷する',
    },
    S: {
      firstStep: '社員が使える制度・機会をいったん棚卸しし、実際に使われているかを確認しましょう。',
      d30: '利用可能な機会を棚卸し', d60: '希望申請の流れを試行', d90: '対象者の制度認知率',
      ctaLabel: '制度の見直しを相談する',
    },
    C: {
      firstStep: '挑戦や異動希望を話しづらい理由を、匿名で現場に聞いてみましょう。',
      d30: '挑戦をためらう理由を匿名で聞く', d60: '部署横断の経験共有会を試す', d90: '希望を話せると答えた割合',
      ctaLabel: '職場での支援を相談する',
    },
    M: {
      firstStep: '直近の面談で決めた行動を次の面談で振り返ったか、管理職と社員の双方に聞いてみましょう。',
      d30: '管理職と社員に面談実態を聞く', d60: '共通の面談ガイドを試す', d90: '前回行動の振り返り率',
      ctaLabel: '上長向けレポート例を見る',
    },
    A: {
      firstStep: '社員が自分で選んで行動した例を集め、何が後押しになったかを確かめましょう。',
      d30: '社員が選んだ行動の例を集める', d60: '本人が次の行動を決める場を設ける', d90: '期限内に行動した割合',
      ctaLabel: 'TALENVIAの本人向けレポート例を見る',
    },
    D: {
      firstStep: 'いま把握できていない項目を整理し、どこから見えるようにするかを決めましょう。',
      d30: '把握できない項目を整理', d60: '共有範囲を決めて集計を試す', d90: '面談後の状況を確認できた割合',
      ctaLabel: '管理者向けレポート例を見る',
    },
    interview: {
      firstStep: '前回の面談で決めた行動を確認し、次回の振り返り日を面談の場で決めましょう。',
      d30: '前回決めた行動を確認', d60: '次回の振り返り日を面談中に決める', d90: '行動実行率',
      ctaLabel: 'AIキャリア面談のデモを相談する',
    },
    settled: {
      firstStep: 'うまくいっている支援の好事例を集め、別部門でも再現できるか試しましょう。',
      d30: '支援の好事例を集める', d60: '別部門で再現を試す', d90: '展開先での継続率',
      ctaLabel: '他部署への展開を相談する',
    },
  };

  /* 詳細レポート用コンテンツ（観点別の解説。スコア帯で出し分け） */
  const DOMAIN_NARRATIVE = {
    E: {
      high: '経営層がキャリア自律支援の意義を明確に発信できており、全社の取り組みの土台ができています。メッセージを施策や評価と結びつけ、継続的に発信していく段階です。',
      mid: '方針は示されつつありますが、現場まで一貫して伝わりきっていない可能性があります。「なぜ取り組むのか」を短い言葉で繰り返し発信することが有効です。',
      low: 'キャリア自律を支援する目的が、まだ全社で共有されていない状態です。まず経営と人事で狙いを言語化することが出発点になります。',
    },
    S: {
      high: '社員が使える制度・機会が整い、実際に活用されています。利用状況を定点で確認し、使われていない制度を見直す段階です。',
      mid: '制度は一定整っているものの、認知・活用に差がある可能性があります。棚卸しと利用動線の整理が効果的です。',
      low: '自律的なキャリア形成を後押しする制度・機会が十分に整っていない状態です。まず現状の棚卸しから始めるとよいでしょう。',
    },
    C: {
      high: '挑戦や希望を話しやすい風土があり、行動につながりやすい土壌です。好事例を可視化し、横展開していく段階です。',
      mid: '話しやすさに部署差がある可能性があります。心理的なハードルの所在を把握することが有効です。',
      low: '挑戦や異動希望を話しづらい雰囲気がある可能性があります。まず率直な声を匿名で把握することが第一歩です。',
    },
    M: {
      high: '管理職が面談やキャリア対話を機能させられています。好事例の共有で全体の底上げを図る段階です。',
      mid: '面談の質に管理職間でばらつきがある可能性があります。共通ガイドの提供が効果的です。',
      low: '管理職がキャリア支援を担う準備が十分でない可能性があります。面談の実態把握と支援ツールの提供が有効です。',
    },
    A: {
      high: '社員が自ら考え行動する動きが生まれています。行動を次につなげる場を継続的に設ける段階です。',
      mid: '一部の社員に自律的な行動が見られますが、全体への広がりはこれからです。行動のきっかけづくりが有効です。',
      low: '社員が自らキャリアを選び行動する機会がまだ限られている状態です。小さな選択・行動の後押しから始めるとよいでしょう。',
    },
    D: {
      high: '取り組みの状況をデータで把握し、改善に活かせています。指標を定点観測し施策と結びつける段階です。',
      mid: '一部は可視化されていますが、全体像の把握はこれからです。見るべき指標の優先順位づけが有効です。',
      low: '取り組みの状況がまだ見えにくい状態です。まず何を把握したいかを決め、見える化する範囲を絞ることが第一歩です。',
    },
  };

  /** スコア帯（high>=70 / mid>=40 / low）を返す */
  function scoreBand(score) {
    if (score >= 70) return 'high';
    if (score >= 40) return 'mid';
    return 'low';
  }

  /* 課題への取り組み施策例（一般論。NODIAの支援領域を自然に併記） */
  const PLAYBOOK = {
    E: {
      items: [
        { title: '目的の言語化と発信', purpose: '「なぜ自社がキャリア自律を支援するのか」という問いに、経営と人事が同じ言葉で答えられる状態をつくります。目的が曖昧なままでは、現場は「また新しい施策か」と受け止め、取り組みが長続きしません。', how: '経営と人事で、支援の狙い（事業戦略や人材戦略とのつながり）を1〜2文に整理します。その言葉を経営メッセージ・管理職会議・社内報など複数のチャネルで、一度きりにせず繰り返し発信し、現場の具体的な行動と結びつけて伝えます。', pitfall: '通達を一度出しただけで「伝えた」とみなしてしまい、日々の行動や評価と結びつかないまま、メッセージが形骸化してしまうこと。' },
        { title: '方針と施策の接続', purpose: '発信したメッセージと、実際の制度・評価・運用が矛盾しない状態をつくります。言葉と仕組みがずれていると、社員は「本音では求められていない」と受け取ってしまいます。', how: '掲げた方針が、既存の人事制度・評価基準・上長の期待と食い違っていないかを点検し、ずれている箇所から優先的に見直します。大きな制度改定を待たず、小さな整合から着手します。', pitfall: '旗振りの言葉だけが先行し、制度や評価が従来のままで、社員の実感が伴わないこと。' },
      ],
      nodia: '経営・人事の方針設計や、制度との整合づくりは、NODIAの組織・人事コンサルティングでご支援できる領域です。',
    },
    S: {
      items: [
        { title: '制度・機会の棚卸し', purpose: '社員が実際に使える制度・機会を一覧化し、「何があり、何が足りず、何が重複しているか」を客観的に把握します。制度は作ること以上に、使われているかを確認することが重要です。', how: '社内公募・異動希望・学習支援・越境や副業などの機会を洗い出し、それぞれの利用実績（申請数・利用率）と並べて確認します。使われていない制度は、周知不足なのか設計上の問題なのかを切り分けます。', pitfall: '制度は整っているのに社員に知られていない、あるいは知られていても使いにくく、結局活用されないまま放置されること。' },
        { title: '利用動線の整理', purpose: '制度を「知ってから使うまで」のハードルを下げ、社員が迷わず最初の一歩を踏み出せるようにします。', how: '希望申請や相談の流れ（誰に・どこで・どう申し込むか）を明文化し、まず一部の部署で小さく試行して、つまずきやすい箇所を洗い出しながら改善します。', pitfall: '手続きや承認が複雑で、申請にたどり着く前に社員があきらめてしまうこと。' },
      ],
      nodia: '制度設計・運用の見直しや利用促進の設計は、NODIAの人事コンサルティングでご一緒できます。',
    },
    C: {
      items: [
        { title: '率直な声の把握', purpose: '「挑戦や異動希望を話しづらい」と感じる理由と、その程度の部署差を正確につかみます。風土は印象で語られがちなので、まず事実を集めることから始めます。', how: '挑戦や希望をためらう理由を匿名で聞き取り（サーベイや1on1メモの集約など）、部署・階層ごとの違いを可視化します。特に声が出にくい層の実態に注目します。', pitfall: '記名式や上長同席で聞いてしまい、本音が出ないまま「特に問題はない」と誤認してしまうこと。' },
        { title: '越境・交流の機会づくり', purpose: '社員が自分のキャリアを考えるきっかけを、日常の中に増やします。視野が広がることで、自律的な行動が生まれやすくなります。', how: '部署横断の経験共有会、他部署の仕事を体験するジョブシャドウ、社内の挑戦事例の紹介などを、小さく試して反応を見ながら段階的に広げます。', pitfall: 'もともと意欲の高い一部の社員だけが参加し、本当に届けたい層に広がらないこと。' },
      ],
      nodia: '風土の診断や、対話・交流施策の設計は、NODIAの組織開発でご支援できます。',
    },
    M: {
      items: [
        { title: '面談の実態把握', purpose: '管理職による面談の「質」のばらつきを見えるようにします。実施回数は揃っていても、中身が伴っているとは限りません。', how: '直近の面談で決めた行動が、次の面談できちんと振り返られているかを、管理職と社員の双方に確認します。あわせて、うまく機能している管理職のやり方も把握し、横展開のヒントにします。', pitfall: '面談の実施回数や実施率だけを追い、対話の中身や社員の納得感を見落としてしまうこと。' },
        { title: '共通ガイドの提供', purpose: '誰が面談しても一定の質が保たれるよう、進め方の「型」を共有します。管理職個人の力量だけに依存しない状態を目指します。', how: '面談の目的・問いかけの例・記録の残し方をまとめたガイドを用意し、まず試行して現場の声を反映しながら改善します。必要に応じて短い研修も組み合わせます。', pitfall: 'ガイドを配っただけで運用が伴わず、使われないまま形骸化してしまうこと。' },
      ],
      nodia: '管理職の面談力強化は、NODIAの研修やAIキャリア面談（TALENVIA）でご支援できます。',
    },
    A: {
      items: [
        { title: '行動のきっかけづくり', purpose: '社員が「自分で選んで動く」経験を積める場を増やします。指示待ちではなく、本人が次の一歩を決めることが自律の起点になります。', how: '1on1やキャリアワークショップなどで、本人が次にとる行動を自分の言葉で決める機会を設けます。小さな一歩から始め、実行できたことを丁寧に承認します。', pitfall: '会社側が行動内容まで指示してしまい、結局「やらされ」になって自律につながらないこと。' },
        { title: '行動事例の共有', purpose: '自ら動いた社員の事例を共有し、「自分にもできそう」という感覚を周囲に広げます。', how: '自分で選んで行動した事例を集め、何がその後押しになったのか（上長の関わり・制度・きっかけ）とセットで紹介します。華々しい成功談より、等身大の事例を重視します。', pitfall: '成果の大きい一部の事例だけを取り上げ、「特別な人の話」と受け取られて再現性が伝わらないこと。' },
      ],
      nodia: '社員本人の自律支援には、TALENVIA（AIキャリア面談・スキルアセスメント）が活用できます。',
    },
    D: {
      items: [
        { title: '把握したい項目の決定', purpose: '「何を見えるようにしたいか」を先に決め、測る対象を絞り込みます。目的のないデータ収集は続かず、活用もされません。', how: '面談の実施状況・社員の行動・キャリア希望などの候補から、まず意思決定に使う指標を数個に絞ります。完璧を求めず、いま見られるものから始めます。', pitfall: 'あれもこれも集めようとして負荷が高まり、集計すること自体が目的化して続かなくなること。' },
        { title: '定点観測の仕組み化', purpose: '一度きりの集計で終わらせず、変化を継続的に追える状態をつくります。変化が見えると、施策を見直す判断ができるようになります。', how: '共有する範囲と頻度を決めて集計を試し、四半期などの定期的な確認として運用に乗せます。数値は施策の振り返りとセットで扱い、改善につなげます。', pitfall: '集計して満足してしまい、結果を施策の改善につなげる場がないまま放置されてしまうこと。' },
      ],
      nodia: '取り組みの可視化・効果検証の設計は、NODIAのデータ活用支援でご一緒できます。',
    },
  };

  /* ============================================================
     2. 採点ロジック（純関数。表示側で再計算しない）
  ============================================================ */

  /** 回答値が有効な数値回答か（1〜6の整数） */
  function isNumericAnswer(v) {
    return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 6;
  }

  /** 回答値が「把握していない」か */
  function isDontKnow(v) {
    return v === CONFIG.dontKnowValue;
  }

  /** 1問のスコア化 */
  function answerToScore(v) {
    return (v - CONFIG.scoring.base) * CONFIG.scoring.step;
  }

  /**
   * 全回答から採点結果を算出する。
   * @param {Object} answers { E1:5, E2:5, ..., D1:'dk' }
   * @returns {Object} 採点結果
   */
  function computeScores(answers) {
    const result = {
      domains: {},          // key -> { valid, score|null, numericCount, dkCount }
      numericTotal: 0,      // 数値回答の総数（0〜24）
      hasReserved: false,   // 保留領域が1つでもあるか
      allValid: false,
      totalScore: null,     // 全領域有効時のみ（未丸め）
      displayTotal: null,   // 四捨五入
      stage: null,          // { level, name } | null（保留時）
      gaps: [],             // [{a,b,label,diff}]
      type: null,           // { key, name, reason, focusKey }
      answeredAll: false,   // 24問すべてに回答（数値 or dk）があるか
    };

    // 領域ごとに集計
    CONFIG.domains.forEach((d) => {
      const qs = CONFIG.questions.filter((q) => q.domain === d.key);
      let numericScores = [];
      let dkCount = 0;
      qs.forEach((q) => {
        const v = answers[q.id];
        if (isNumericAnswer(v)) numericScores.push(answerToScore(v));
        else if (isDontKnow(v)) dkCount += 1;
      });
      const numericCount = numericScores.length;
      const valid = numericCount >= CONFIG.scoring.minNumericForValid;
      const hasData = numericCount > 0;
      const avg = hasData
        ? numericScores.reduce((a, b) => a + b, 0) / numericCount
        : null;
      // 領域点は整数表示（差分・タイプ判定も整数で行う）
      const score = valid ? Math.round(avg) : null;
      // 表示用スコア：3問未満でも答えた分で算出（参考値）。回答ゼロは0点扱い。
      const displayScore = hasData ? Math.round(avg) : 0;
      // 参考値フラグ（数値回答が3問未満）
      const isReference = !valid;
      result.domains[d.key] = { valid, score, displayScore, isReference, hasData, numericCount, dkCount };
      result.numericTotal += numericCount;
      if (!valid) result.hasReserved = true;
    });

    result.allValid = CONFIG.domains.every((d) => result.domains[d.key].valid);
    // 総合点に参考値（3問未満の観点）を含むか
    result.isReferenceTotal = result.hasReserved;

    // 24問すべてに回答（数値 or 把握していない）があるか＝完了可能か
    result.answeredAll = CONFIG.questions.every((q) => {
      const v = answers[q.id];
      return isNumericAnswer(v) || isDontKnow(v);
    });

    // 総合点・ステージ（常に算出。参考値・0点を含めて必ず結果を出す）
    const sum = CONFIG.domains.reduce((s, d) => s + result.domains[d.key].displayScore, 0);
    result.totalScore = sum / CONFIG.domains.length; // 未丸め
    result.displayTotal = Math.round(result.totalScore);
    result.stage = getStage(result.displayTotal);

    // 領域差（有効な組のみ・整数領域点で算出）
    result.gaps = computeGaps(result.domains);

    // タイプ判定（保留があれば保留＝null）
    if (!result.hasReserved) {
      result.type = determineType(result.domains, result.gaps, answers);
    }

    return result;
  }

  /** 表示総合点からステージを返す */
  function getStage(displayScore) {
    const s = CONFIG.stages.find((st) => displayScore >= st.min && displayScore <= st.max);
    return s ? { level: s.level, name: s.name } : null;
  }

  /** 領域差分析：候補ペアから差（first−second）≥しきい値を降順で返す */
  function computeGaps(domains) {
    const out = [];
    CONFIG.gapPairs.forEach((p) => {
      const da = domains[p.a];
      const db = domains[p.b];
      if (!da.valid || !db.valid) return; // 有効な組のみ
      const diff = da.score - db.score;
      if (diff >= CONFIG.gapThreshold) {
        out.push({ a: p.a, b: p.b, label: p.label, diff });
      }
    });
    // 差の降順。同点は gapPairs の記載順（安定ソートを利用）
    out.sort((x, y) => y.diff - x.diff);
    return out;
  }

  /** タイプ判定（優先順に適用）。理由も返す */
  function determineType(domains, gaps, answers) {
    const label = (k) => CONFIG.domains.find((d) => d.key === k).label;

    // 優先1：全領域80点以上 → 組織定着型
    if (CONFIG.domains.every((d) => domains[d.key].score >= 80)) {
      return {
        key: 'settled', name: TYPES.settled.name, focusKey: 'settled',
        reason: '6つの観点すべてが80点以上で、組織・上司・個人が連動している状態です。',
      };
    }

    // 優先2：面談後の行動に課題がある型
    const s3 = answers.S3, m1 = answers.M1, a3 = answers.A3, m4 = answers.M4;
    const allFourNumeric = [s3, m1, a3, m4].every(isNumericAnswer);
    if (allFourNumeric && s3 >= 5 && m1 >= 5 && a3 <= 3 && m4 <= 3) {
      return {
        key: 'interview', name: TYPES.interview.name, focusKey: 'interview',
        reason: `面談の仕組み（S3=${s3}）と管理職の傾聴（M1=${m1}）は整う一方、社員が次の行動を自ら決める（A3=${a3}）・前回行動の振り返り（M4=${m4}）が追いついていません。`,
      };
    }

    // 優先3〜7：最大差（＝しきい値以上の候補の先頭）で判定
    const top = gaps[0] || null;
    if (top) {
      const pairKey = `${top.a}-${top.b}`;
      const focusKey = top.b; // 最大差の右側（遅れている領域）を優先
      const reasonBase = `${label(top.a)}は${domains[top.a].score}点、${label(top.b)}は${domains[top.b].score}点で、${top.diff}ポイントの差があります。`;
      if (pairKey === 'S-M' || pairKey === 'S-A') {
        return { key: 'systemLed', name: TYPES.systemLed.name, focusKey, reason: reasonBase };
      }
      if (pairKey === 'E-M') {
        return { key: 'visionLed', name: TYPES.visionLed.name, focusKey, reason: reasonBase };
      }
      if (pairKey === 'M-A') {
        return { key: 'supportToAction', name: TYPES.supportToAction.name, focusKey, reason: reasonBase };
      }
      if (pairKey === 'S-D') {
        return { key: 'verification', name: TYPES.verification.name, focusKey, reason: reasonBase };
      }
      if (pairKey === 'M-S') {
        return { key: 'fieldLed', name: TYPES.fieldLed.name, focusKey, reason: reasonBase };
      }
    }

    // 優先8：該当なし（領域間の大きな差なし）
    // 全体が低い場合は基盤整備、そうでなければ最低領域を確認対象にする
    const valids = CONFIG.domains.map((d) => ({ key: d.key, score: domains[d.key].score }));
    const lowest = valids.reduce((min, c) => (c.score < min.score ? c : min), valids[0]);
    const avg = valids.reduce((s, c) => s + c.score, 0) / valids.length;
    const reason = avg < 40
      ? '6つの観点の間に大きな差はありませんが、全体的に低い水準です。まず推進の基盤づくりから始めましょう。'
      : `6つの観点の間に大きな差はありません。相対的に低い${label(lowest.key)}（${lowest.score}点）から見直すとよいでしょう。`;
    return { key: 'flat', name: TYPES.flat.name, focusKey: lowest.key, reason };
  }

  /** タイプから改善フォーカス用のアクション行を返す */
  function getActionFor(scores) {
    if (scores.type) {
      const t = scores.type;
      if (t.key === 'settled') return { key: 'settled', ...ACTIONS.settled };
      if (t.key === 'interview') return { key: 'interview', ...ACTIONS.interview };
      // それ以外はフォーカス領域（最大差の右側／差なしは最低領域）
      const key = t.focusKey;
      return ACTIONS[key] ? { key, ...ACTIONS[key] } : null;
    }
    // 参考値ケース（判定保留あり）：データのある最低スコアの観点をフォーカスにする
    const cand = CONFIG.domains
      .map((d) => ({ key: d.key, dm: scores.domains[d.key] }))
      .filter((x) => x.dm && x.dm.hasData)
      .sort((a, b) => a.dm.displayScore - b.dm.displayScore)[0];
    return (cand && ACTIONS[cand.key]) ? { key: cand.key, ...ACTIONS[cand.key] } : null;
  }

  // 公開（テスト用）
  window.COS_V2 = window.COS_V2 || {};
  window.COS_V2.CONFIG = CONFIG;
  window.COS_V2.computeScores = computeScores;
  window.COS_V2.getStage = getStage;
  window.COS_V2.buildPrintArea = buildPrintArea; // 検証用（印刷ダイアログを出さずにレポートDOMを生成）

  /* ============================================================
     3. 計測（PII を送らない薄いラッパ）
  ============================================================ */
  const analytics = {
    fired: {},
    push(name, props) {
      if (!CONFIG.flags.analyticsEnabled) return;
      const payload = Object.assign({ event: name, cos_version: 'v2' }, props || {});
      // dataLayer があれば push、無ければローカル配列に保持（検証用）
      if (Array.isArray(window.dataLayer)) {
        window.dataLayer.push(payload);
      } else {
        window.__cosV2Events = window.__cosV2Events || [];
        window.__cosV2Events.push(payload);
      }
      if (window.console && console.debug) console.debug('[cos-v2 event]', payload);
    },
    once(name, props) {
      if (this.fired[name]) return;
      this.fired[name] = true;
      this.push(name, props);
    },
  };
  window.COS_V2.analytics = analytics;

  /* ============================================================
     4. アプリ状態
  ============================================================ */
  const state = {
    sessionId: '',
    attr: { industry: '', size: '', jobRole: '' },
    contact: { company: '', name: '', email: '' }, // 結果表示前に取得（必須）
    answers: {},        // { E1:5, ... }
    order: [],          // 設問の表示順（= CONFIG.questions の順）
    idx: 0,             // 現在の設問インデックス
    scores: null,       // computeScores の結果
    extra: { issues: [], measures: [], consideration: '' },
    refData: {},        // 参考データ入力
  };

  /* ============================================================
     5. ユーティリティ
  ============================================================ */
  const esc = (s) => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const root = () => document.getElementById('v2-root');

  function setScreen(html) {
    root().innerHTML = html;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function domainLabel(key) {
    return CONFIG.domains.find((d) => d.key === key).label;
  }

  /** 共通ステッパー（①組織情報 → ②設問 → ③結果） */
  function renderSteps(active) {
    const steps = [[1, '組織情報'], [2, '設問'], [3, '結果']];
    return `<ol class="v2-steps" aria-label="進捗">${steps.map(([n, label]) => {
      const cls = n < active ? 'is-done' : (n === active ? 'is-active' : '');
      return `<li class="v2-steps__item ${cls}"><span class="v2-steps__n">${n}</span><span class="v2-steps__label">${esc(label)}</span></li>`;
    }).join('')}</ol>`;
  }

  /* --- 回答の一時保存（sessionStorage・リロード復元用） --- */
  const PERSIST_KEY = 'cos_v2_progress';
  function saveProgress(phase) {
    try {
      sessionStorage.setItem(PERSIST_KEY, JSON.stringify({
        v: 1, phase,
        attr: state.attr,
        answers: state.answers,
        idx: state.idx,
      }));
    } catch (e) { /* 保存不可環境は無視 */ }
  }
  function loadProgress() {
    try { return JSON.parse(sessionStorage.getItem(PERSIST_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function clearProgress() {
    try { sessionStorage.removeItem(PERSIST_KEY); } catch (e) { /* no-op */ }
  }

  /* ============================================================
     6. 画面：LP
  ============================================================ */
  function renderLP() {
    analytics.once('lp_view', { screen: 'lp' });
    const c = CONFIG.copy;
    // 結果見本（ケースA）を動的生成＝実スコアに基づくダッシュボード
    const sample = buildSampleCaseA();
    const bars = CONFIG.domains.map((d) => {
      const v = sample.scores[d.key];
      return `
        <div class="v2-dash__bar-row">
          <span class="v2-dash__bar-name">${esc(d.label)}</span>
          <span class="v2-dash__bar-track"><span class="v2-dash__bar-fill" style="width:${v}%"></span></span>
          <span class="v2-dash__bar-val">${v}</span>
        </div>`;
    }).join('');

    setScreen(`
      <section class="v2-screen v2-lp">
        <section class="v2-hero">
          <div class="v2-hero__inner">
            <div class="v2-hero__main">
              <span class="v2-hero__eyebrow">${esc(c.audience)}</span>
              <h1 class="v2-hero__title">${esc(c.heroMainTitle).replace('推進度診断', '<wbr>推進度診断')}</h1>
              <p class="v2-hero__lead">${esc(c.heroDescription)}</p>
              <div class="v2-hero__actions">
                <button id="v2-start-lp" class="btn v2-hero__cta">${esc(c.ctaMain)}</button>
                <span class="v2-hero__meta">全24問・約5分</span>
              </div>
              <img class="v2-hero__compass" src="compass.webp" alt="" aria-hidden="true" width="420" height="420" loading="eager" decoding="async">
            </div>

            <aside class="v2-hero__preview" aria-label="診断結果のサンプル">
              <div class="v2-dash">
                <div class="v2-dash__head">
                  <span class="v2-dash__title">診断結果のサンプル</span>
                  <span class="v2-dash__stage">Stage ${sample.stageLevel}｜${esc(sample.stageName)}</span>
                </div>
                <div class="v2-dash__top">
                  <div class="v2-dash__score">
                    <span class="v2-dash__score-label">総合スコア</span>
                    <span><span class="v2-dash__score-num">${sample.displayTotal}</span><span class="v2-dash__score-unit">点</span></span>
                  </div>
                  <div class="v2-dash__radar">${buildRadarSVG(sample.scores)}</div>
                </div>
                <div class="v2-dash__bars">${bars}</div>
                <p class="v2-dash__note">※ 回答例から生成した結果イメージです。</p>
              </div>
            </aside>
          </div>
        </section>
      </section>
    `);
    document.getElementById('v2-start-lp').addEventListener('click', () => renderAttr());
  }

  /** 6観点スコア(0-100)からレーダーチャートのインラインSVGを生成（ヒーロー見本用） */
  function buildRadarSVG(scoreMap) {
    const cx = 100, cy = 100, maxR = 74, n = CONFIG.domains.length;
    const ang = (i) => (-90 + (360 / n) * i) * Math.PI / 180;
    const pt = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    const poly = (f) => CONFIG.domains.map((d, i) => pt(i, maxR * f).map((v) => v.toFixed(1)).join(',')).join(' ');
    const axes = CONFIG.domains.map((d, i) => {
      const [x, y] = pt(i, maxR);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#D0D8E0" stroke-width="1"/>`;
    }).join('');
    const dataPts = CONFIG.domains.map((d, i) => pt(i, maxR * ((scoreMap[d.key] || 0) / 100)));
    const dataPoly = dataPts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
    const dots = dataPts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="#2D8B92" stroke="#fff" stroke-width="1.5"/>`).join('');
    return `
      <svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="6つの観点のレーダーチャート（サンプル）">
        <polygon points="${poly(1)}" fill="#F5F7FA" stroke="#D0D8E0" stroke-width="1.2"/>
        <polygon points="${poly(0.66)}" fill="none" stroke="#E8EDF2" stroke-width="1"/>
        <polygon points="${poly(0.33)}" fill="none" stroke="#E8EDF2" stroke-width="1"/>
        ${axes}
        <polygon points="${dataPoly}" fill="rgba(74,190,183,0.42)" stroke="#2D8B92" stroke-width="2.5" stroke-linejoin="round"/>
        ${dots}
      </svg>`;
  }

  /** ケースA（5,5,3,2,3,2）の結果を生成して見本に使う */
  function buildSampleCaseA() {
    const vals = { E: 5, S: 5, C: 3, M: 2, A: 3, D: 2 };
    const ans = {};
    CONFIG.questions.forEach((q) => { ans[q.id] = vals[q.domain]; });
    const sc = computeScores(ans);
    const act = getActionFor(sc);
    const scoreMap = {};
    CONFIG.domains.forEach((d) => { scoreMap[d.key] = sc.domains[d.key].score; });
    return {
      typeName: sc.type ? sc.type.name : '',
      reason: sc.type ? sc.type.reason : '',
      firstStep: act ? act.firstStep : '',
      scores: scoreMap,
      displayTotal: sc.displayTotal,
      stageName: sc.stage ? sc.stage.name : '',
      stageLevel: sc.stage ? sc.stage.level : '',
    };
  }

  /* ============================================================
     7. 画面：属性入力（業界・規模・担当業務）
  ============================================================ */
  function renderAttr() {
    const opt = (list, v) => ['<option value="">選択してください</option>']
      .concat(list.map((x) => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}</option>`))
      .join('');
    const field = (id, label, hint, list, val, errMsg) => `
      <div class="v2-field">
        <label class="v2-label" for="${id}">${label} <span class="v2-req">必須</span></label>
        <p class="v2-field__hint">${hint}</p>
        <div class="v2-select-wrap">
          <select id="${id}" class="v2-select">${opt(list, val)}</select>
        </div>
        <p class="v2-field__error" id="${id}-err" hidden>${errMsg}</p>
      </div>`;
    setScreen(`
      <section class="v2-screen v2-attr">
        <div class="v2-inner v2-inner--narrow">
          <div class="v2-attr-card">
            ${renderSteps(1)}
            <h2 class="v2-h2">はじめに、組織の基本情報を選んでください</h2>
            <p class="v2-note">診断結果を自社の文脈に合わせて表示するために使います。全24問・約5分で回答できます。</p>
            <form id="v2-attr-form" class="v2-form" novalidate>
              ${field('v2-industry', '業界', '主たる事業領域をお選びください。', CONFIG.industries, state.attr.industry, '業界を選択してください。')}
              ${field('v2-size', '従業員数', '単体の従業員規模の目安で構いません。', CONFIG.sizes, state.attr.size, '従業員数を選択してください。')}
              ${field('v2-jobrole', '担当業務', '回答者ご自身の役割に最も近いものをお選びください。', CONFIG.jobRoles, state.attr.jobRole, '担当業務を選択してください。')}
              <button type="submit" id="v2-start-diag" class="btn btn--primary btn--large btn--block" disabled>診断をはじめる（全24問）</button>
            </form>
            <button id="v2-back-lp" class="btn btn--ghost btn--sm v2-attr__back">← トップに戻る</button>
          </div>
        </div>
      </section>
    `);
    const form = document.getElementById('v2-attr-form');
    const btn = document.getElementById('v2-start-diag');
    const fields = ['v2-industry', 'v2-size', 'v2-jobrole'];
    const check = () => {
      btn.disabled = !fields.every((id) => document.getElementById(id).value);
    };
    fields.forEach((id) => {
      const el = document.getElementById(id);
      const err = document.getElementById(`${id}-err`);
      el.addEventListener('change', () => {
        const empty = !el.value;
        err.hidden = !empty;
        el.classList.toggle('is-error', empty);
        // 入力途中の値を一時保存（リロード復元用）
        state.attr.industry = document.getElementById('v2-industry').value;
        state.attr.size = document.getElementById('v2-size').value;
        state.attr.jobRole = document.getElementById('v2-jobrole').value;
        saveProgress('attr');
        check();
      });
    });
    check();
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      // 未選択があれば近接エラーを表示（通常はボタンが無効のため到達しない）
      let firstInvalid = null;
      fields.forEach((id) => {
        const el = document.getElementById(id);
        const err = document.getElementById(`${id}-err`);
        const empty = !el.value;
        err.hidden = !empty;
        el.classList.toggle('is-error', empty);
        if (empty && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }
      state.attr.industry = document.getElementById('v2-industry').value;
      state.attr.size = document.getElementById('v2-size').value;
      state.attr.jobRole = document.getElementById('v2-jobrole').value;
      startDiagnosis();
    });
    document.getElementById('v2-back-lp').addEventListener('click', () => renderLP());
  }

  /* ============================================================
     8. 画面：設問フロー
  ============================================================ */
  function startDiagnosis() {
    state.order = CONFIG.questions.slice();
    state.idx = 0;
    analytics.once('diagnosis_start', { screen: 'question', version: 'v2' });
    saveProgress('question');
    renderQuestion();
  }

  function renderQuestion() {
    const q = state.order[state.idx];
    const total = state.order.length;
    const num = state.idx + 1;
    const current = state.answers[q.id];
    const domainTotal = CONFIG.domains.length;
    const domainStep = CONFIG.domains.findIndex((d) => d.key === q.domain) + 1;
    const pad2 = (n) => String(n).padStart(2, '0');
    analytics.push('question_view', { question_id: q.id, index: num });
    saveProgress('question'); // 現在位置を一時保存（リロード復元用）

    // 回答目盛り：同サイズの番号ボックス（1〜6）。左＝当てはまらない 〜 右＝当てはまる。
    const scaleValues = [1, 2, 3, 4, 5, 6]; // 左→右（昇順）
    const dots = scaleValues.map((v) => {
      const o = CONFIG.scaleOptions.find((x) => x.value === v);
      const sel = current === v;
      return `
        <button type="button"
          class="v2-opt${sel ? ' is-selected' : ''}"
          data-value="${v}" role="radio" aria-checked="${sel}"
          aria-label="${esc(o.label)}" title="${esc(o.label)}">
          <span class="v2-opt__num">${v}</span>
        </button>`;
    }).join('');

    setScreen(`
      <section class="v2-screen v2-question">
        <div class="v2-inner v2-inner--question v2-q-anim">
          ${renderSteps(2)}
          <div class="v2-qp">
            <div class="v2-qp__meta">
              <span class="v2-qp__count">設問 ${num} / ${total}</span>
              <span class="v2-qp__domain">観点：${esc(domainLabel(q.domain))}</span>
            </div>
            <div class="v2-progress"><div class="v2-progress__bar" style="width:${(num / total) * 100}%"></div></div>
          </div>

          ${num === 1 ? `<p class="v2-q-intro">${esc(CONFIG.copy.questionIntro)}</p>` : ''}

          <p class="v2-q-eyebrow">QUESTION ${pad2(num)}</p>
          <h2 class="v2-q-text">${esc(q.text)}</h2>
          <p class="v2-q-guide">自社の現在の状況に最も近いものをお選びください。</p>

          <div class="v2-scale" role="radiogroup" aria-label="当てはまる度合いを選択">
            <div class="v2-scale__opts">${dots}</div>
            <div class="v2-scale__ends">
              <span class="v2-scale__end">当てはまらない</span>
              <span class="v2-scale__end">当てはまる</span>
            </div>
          </div>
          <button type="button" class="v2-dk-btn${current === CONFIG.dontKnowValue ? ' is-selected' : ''}"
            data-value="dk" aria-pressed="${current === CONFIG.dontKnowValue}">
            把握していない（この項目は分からない）
          </button>

          <div class="v2-q-nav">
            <button type="button" id="v2-prev" class="btn btn--ghost btn--sm">${state.idx === 0 ? '← 組織情報の入力に戻る' : '← 前の設問'}</button>
          </div>
          <p class="v2-q-foot">選択すると自動的に次の設問へ進みます。前の設問に戻ると回答は保持されます。</p>
        </div>
      </section>
    `);

    // 連打による二重遷移を防ぐためのロック
    let locked = false;
    const choose = (val) => {
      if (locked) return;
      locked = true;
      state.answers[q.id] = val;
      saveProgress('question'); // 回答を一時保存
      // 選択の視覚フィードバック（塗りつぶし＋ポップ）を見せてから自動遷移
      root().querySelectorAll('.v2-opt, .v2-dk-btn').forEach((b) => b.classList.remove('is-selected'));
      const picked = (val === CONFIG.dontKnowValue)
        ? root().querySelector('.v2-dk-btn')
        : root().querySelector(`.v2-opt[data-value="${val}"]`);
      if (picked) { picked.classList.add('is-selected', 'is-justpicked'); }
      setTimeout(() => {
        if (state.idx < total - 1) {
          state.idx += 1;
          renderQuestion();
        } else {
          finish();
        }
      }, 300);
    };

    root().querySelectorAll('.v2-opt').forEach((b) => {
      b.addEventListener('click', () => choose(Number(b.dataset.value)));
    });
    root().querySelector('.v2-dk-btn').addEventListener('click', () => choose(CONFIG.dontKnowValue));

    const prev = document.getElementById('v2-prev');
    if (prev) prev.addEventListener('click', () => {
      if (state.idx > 0) {
        state.idx -= 1; renderQuestion();
      } else {
        // 1問目では前の設問が無いので、前の画面（組織情報の入力）に戻る
        if (root().__keyHandler) {
          document.removeEventListener('keydown', root().__keyHandler);
          root().__keyHandler = null;
        }
        renderAttr();
      }
    });

    // キーボード（1〜6、0=把握していない）
    root().__keyHandler && document.removeEventListener('keydown', root().__keyHandler);
    const handler = (e) => {
      if (!document.getElementById('v2-question-active')) {
        // 設問画面以外では無効化（簡易チェック）
      }
      const n = Number(e.key);
      // 数字キーはボックスの番号に対応（1=左端＝当てはまらない 〜 6=右端＝当てはまる）
      if (n >= 1 && n <= 6) { e.preventDefault(); choose(n); }
      if (e.key === '0') { e.preventDefault(); choose(CONFIG.dontKnowValue); }
    };
    document.addEventListener('keydown', handler);
    root().__keyHandler = handler;
  }

  function finish() {
    // キーボードハンドラ解除
    if (root().__keyHandler) {
      document.removeEventListener('keydown', root().__keyHandler);
      root().__keyHandler = null;
    }
    // 完了可能性チェック（24問すべてに回答があるか）
    state.scores = computeScores(state.answers);
    if (!state.scores.answeredAll) {
      // 未回答があれば完了させない（データ送信もしない）
      alert('未回答の設問があります。すべての設問にお答えください。');
      return;
    }
    analytics.once('diagnosis_complete', { version: 'v2' });
    // 結果を背景に生成し、その上に連絡先ゲート（モーダル）を重ねる
    renderResult(true);
  }

  /* ============================================================
     9. 画面：結果（白基調のSaaSダッシュボード）
  ============================================================ */

  /** 総合スコアのドーナツSVG（0-100） */
  function buildDonut(score) {
    const r = 52, circ = 2 * Math.PI * r;
    const off = circ * (1 - Math.max(0, Math.min(100, score)) / 100);
    return `
      <svg viewBox="0 0 120 120" class="v2-donut" role="img" aria-label="総合スコア ${score}点">
        <circle cx="60" cy="60" r="${r}" fill="none" stroke="#E3E9EF" stroke-width="10"/>
        <circle cx="60" cy="60" r="${r}" fill="none" stroke="#2D8B92" stroke-width="10" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 60 60)"/>
        <text x="60" y="61" text-anchor="middle" dominant-baseline="central" class="v2-donut__num">${score}</text>
      </svg>`;
  }

  /** 結果用レーダー（ラベル＋スコア付き・保留領域に配慮） */
  function buildResultRadarSVG(sc) {
    const cx = 140, cy = 125, maxR = 78, n = CONFIG.domains.length;
    const ang = (i) => (-90 + 360 / n * i) * Math.PI / 180;
    const P = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    const ring = (f) => CONFIG.domains.map((d, i) => P(i, maxR * f).map((v) => v.toFixed(1)).join(',')).join(' ');
    const axes = CONFIG.domains.map((d, i) => {
      const [x, y] = P(i, maxR);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#D0D8E0" stroke-width="1"/>`;
    }).join('');
    const labels = CONFIG.domains.map((d, i) => {
      const dm = sc.domains[d.key];
      const [lx, ly] = P(i, maxR + 15);
      const co = Math.cos(ang(i));
      const anchor = Math.abs(co) < 0.3 ? 'middle' : (co > 0 ? 'start' : 'end');
      // 参考値（3問未満）は末尾に * を付す
      const val = dm.valid ? `${dm.displayScore}` : `${dm.displayScore}*`;
      return `<text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" class="v2-radar__lbl">${esc(d.label)}</text>
              <text x="${lx.toFixed(1)}" y="${(ly + 12).toFixed(1)}" text-anchor="${anchor}" class="v2-radar__val${dm.valid ? '' : ' is-reserved'}">${val}</text>`;
    }).join('');
    const dots = CONFIG.domains.map((d, i) => {
      const dm = sc.domains[d.key];
      const [x, y] = P(i, maxR * (dm.displayScore / 100));
      // 参考値は白抜きの点で区別
      return dm.valid
        ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#2D8B92" stroke="#fff" stroke-width="1.5"/>`
        : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#fff" stroke="#2D8B92" stroke-width="1.5"/>`;
    }).join('');
    // ポリゴンは常に描画（参考値を含む場合は破線で区別）
    const poly = CONFIG.domains.map((d, i) => P(i, maxR * (sc.domains[d.key].displayScore / 100)).map((v) => v.toFixed(1)).join(',')).join(' ');
    const shape = sc.allValid
      ? `<polygon points="${poly}" fill="rgba(45,139,146,0.18)" stroke="#2D8B92" stroke-width="2.5" stroke-linejoin="round"/>`
      : `<polygon points="${poly}" fill="rgba(45,139,146,0.10)" stroke="#2D8B92" stroke-width="2" stroke-dasharray="4 3" stroke-linejoin="round"/>`;
    return `
      <svg viewBox="-48 0 376 250" class="v2-radar" role="img" aria-label="6つの観点のレーダーチャート">
        <polygon points="${ring(1)}" fill="#F7F9FB" stroke="#D0D8E0" stroke-width="1.2"/>
        <polygon points="${ring(0.66)}" fill="none" stroke="#E8EDF2" stroke-width="1"/>
        <polygon points="${ring(0.33)}" fill="none" stroke="#E8EDF2" stroke-width="1"/>
        ${axes}${shape}${dots}${labels}
      </svg>`;
  }

  function renderResult(gated) {
    const sc = state.scores;
    analytics.once('result_view', { version: 'v2' });

    // 冒頭ブロック（タイプが確定していればタイプ表示 / 参考値を含む場合は参考値ヘッド）
    const headBlock = sc.type ? renderTypeHead(sc) : renderReferenceHead(sc);

    // 総合スコア・サマリーカード（ドーナツ）※常に表示
    const refTotalNote = sc.isReferenceTotal
      ? `<p class="v2-score-card__ref">※ 回答が3問未満の観点は参考値（* 印）として算出に含めています。</p>`
      : '';
    const scoreSummaryBlock =
      `<div class="v2-score-card">
         <div class="v2-score-card__donut">${buildDonut(sc.displayTotal)}</div>
         <div class="v2-score-card__body">
           <p class="v2-score-card__label">総合スコア${sc.isReferenceTotal ? '（参考値を含む）' : ''}</p>
           <p class="v2-score-card__score"><span class="v2-score-card__num">${sc.displayTotal}</span><span class="v2-score-card__max">/ 100</span></p>
           <span class="v2-stage-badge">Stage ${sc.stage.level}｜${esc(sc.stage.name)}</span>
           <p class="v2-score-card__sub">回答できた割合：${sc.numericTotal} / ${CONFIG.scoring.totalQuestions}問</p>
           ${refTotalNote}
         </div>
       </div>`;

    // 領域別バー（参考値・未測定はバッジで区別）
    const barRows = CONFIG.domains.map((d) => {
      const dm = sc.domains[d.key];
      const w = dm.displayScore;
      const tag = dm.valid ? '' : (dm.hasData
        ? '<span class="v2-bar-row__tag">参考値</span>'
        : '<span class="v2-bar-row__tag v2-bar-row__tag--none">未測定</span>');
      return `<div class="v2-bar-row">
        <span class="v2-bar-row__name">${esc(d.label)}${tag}</span>
        <span class="v2-bar-row__track"><span class="v2-bar-row__fill${dm.valid ? '' : ' is-reference'}" style="width:${w}%"></span></span>
        <span class="v2-bar-row__val${dm.valid ? '' : ' is-reserved'}">${dm.displayScore}</span>
      </div>`;
    }).join('');

    // 強み（有効かつ高得点。保留・低得点は捏造しない）
    const strengths = CONFIG.domains
      .map((d) => ({ key: d.key, label: d.label, dm: sc.domains[d.key] }))
      .filter((x) => x.dm.valid && x.dm.score >= 60)
      .sort((a, b) => b.dm.score - a.dm.score)
      .slice(0, 2);
    const strengthsBlock = strengths.length
      ? `<div class="v2-rcard">
           <h2 class="v2-rcard__title">強みの観点</h2>
           <div class="v2-strengths">
             ${strengths.map((s) => `<div class="v2-strength"><span class="v2-strength__name">${esc(s.label)}</span><span class="v2-strength__score">${s.dm.score}<span>/100</span></span></div>`).join('')}
           </div>
         </div>`
      : '';

    // 優先的に取り組むべき観点（回答のある観点の低得点から最大2つ・番号カード）
    const weak = CONFIG.domains
      .map((d) => ({ key: d.key, label: d.label, dm: sc.domains[d.key] }))
      .filter((x) => x.dm.hasData)
      .sort((a, b) => a.dm.displayScore - b.dm.displayScore)
      .slice(0, 2);
    const priorityBlock = weak.length
      ? `<div class="v2-rcard">
           <h2 class="v2-rcard__title">優先的に取り組むべき観点</h2>
           <div class="v2-prio">
             ${weak.map((x, i) => {
               const a = ACTIONS[x.key];
               const refTag = x.dm.isReference ? '<span class="v2-prio__ref">参考値</span>' : '';
               return `<div class="v2-prio__item">
                 <span class="v2-prio__num">${String(i + 1).padStart(2, '0')}</span>
                 <div class="v2-prio__body">
                   <p class="v2-prio__name">${esc(x.label)}${refTag}<span class="v2-prio__score">${x.dm.displayScore} / 100</span></p>
                   ${a ? `<p class="v2-prio__act">${esc(a.firstStep)}</p>` : ''}
                 </div>
               </div>`;
             }).join('')}
           </div>
         </div>`
      : '';

    // 改善フォーカスの30/60/90
    const act = getActionFor(sc);
    const improveBlock = act ? renderImprove(act, sc) : '';

    // 未把握項目の確認（保留時や dk がある場合）
    const dkBlock = renderDontKnowList(sc);

    setScreen(`
      <section class="v2-screen v2-result${gated ? ' is-gated' : ''}">
        <div class="v2-inner v2-inner--result">
          <div class="v2-rhead">
            <p class="v2-rhead__eyebrow">ASSESSMENT REPORT</p>
            <h1 class="v2-rhead__title">キャリアオーナーシップ推進度診断　結果</h1>
          </div>

          ${scoreSummaryBlock}
          ${headBlock}

          <div class="v2-rcard">
            <h2 class="v2-rcard__title">6つの観点別スコア</h2>
            <p class="v2-note v2-viewpoint-note">※「観点」とは、キャリアオーナーシップ推進を支える6つの要素です：${CONFIG.domains.map((d) => esc(d.label)).join('／')}。</p>
            <div class="v2-rchart">
              <div class="v2-rchart__radar">${buildResultRadarSVG(sc)}</div>
              <div class="v2-rchart__bars">${barRows}</div>
            </div>
          </div>

          ${strengthsBlock}
          ${priorityBlock}
          ${improveBlock}
          ${dkBlock}

          <p class="v2-disclaimer">${esc(CONFIG.copy.resultDisclaimer)}</p>
          <p class="v2-disclaimer v2-disclaimer--sub">${esc(CONFIG.copy.provisionalNote)}</p>

          <div class="v2-cta">
            <button id="v2-report" class="btn btn--accent btn--block">社内共有用の詳細レポートを受け取る</button>
            <a id="v2-consult" href="${esc(CONFIG.consultUrl)}" target="_blank" rel="noopener" class="btn btn--primary btn--block">${esc(CONFIG.copy.consultCta)}</a>
          </div>

          <div class="v2-share">
            <p class="v2-share__label">診断ツールを共有する</p>
            <div class="v2-share__btns">
              <a id="v2-share-x" href="#" target="_blank" rel="noopener" class="btn btn--ghost btn--sm">Xで共有</a>
              <a id="v2-share-li" href="#" target="_blank" rel="noopener" class="btn btn--ghost btn--sm">LinkedInで共有</a>
              <a id="v2-share-fb" href="#" target="_blank" rel="noopener" class="btn btn--ghost btn--sm">Facebookで共有</a>
            </div>
          </div>

          <div class="v2-retry"><button id="v2-retry" class="btn btn--ghost btn--sm">もう一度診断する</button></div>
          <p class="v2-footer-note">© NODIA Co., Ltd. All Rights Reserved.</p>
        </div>
      </section>
    `);

    // 詳細レポート
    document.getElementById('v2-report').addEventListener('click', () => openReport());
    // 相談クリック計測
    document.getElementById('v2-consult').addEventListener('click', () => analytics.push('consult_click', { cta: 'result-consult' }));

    // SNS共有：診断トップURL＋紹介文のみ（スコア・タイプ・会社名・回答IDは載せない）
    const shareMsg = '自社のキャリアオーナーシップ推進度を6つの観点で簡易診断できます。#キャリアオーナーシップ #NODIA';
    const topUrlRaw = location.origin + location.pathname;
    const shareText = encodeURIComponent(shareMsg);
    const topUrl = encodeURIComponent(topUrlRaw);
    document.getElementById('v2-share-x').href = `https://twitter.com/intent/tweet?text=${shareText}&url=${topUrl}`;
    // LinkedIn：フィード投稿画面に本文（紹介文＋URL）をプリフィルする（Xと同様に空にならない）
    document.getElementById('v2-share-li').href =
      `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(shareMsg + '\n' + topUrlRaw)}`;
    document.getElementById('v2-share-li').addEventListener('click', () => analytics.push('share_click', { sns: 'linkedin' }));
    // Facebook：URL仕様上、本文のプリフィルは不可。共有ダイアログにはOGP（画像・タイトル・説明）が表示される。
    document.getElementById('v2-share-fb').href = `https://www.facebook.com/sharer/sharer.php?u=${topUrl}`;
    document.getElementById('v2-share-fb').addEventListener('click', () => analytics.push('share_click', { sns: 'facebook' }));
    document.getElementById('v2-share-x').addEventListener('click', () => analytics.push('share_click', { sns: 'x' }));

    document.getElementById('v2-retry').addEventListener('click', () => resetAll());

    // 連絡先ゲート（モーダル）。結果は背景にぼかして表示。
    if (gated) mountContactGate();
  }

  /* ============================================================
     9-2. 連絡先ゲート（結果の上に重ねるモーダル）
  ============================================================ */
  function mountContactGate() {
    analytics.once('contact_gate_view', { version: 'v2' });
    const c = state.contact;
    const overlay = document.createElement('div');
    overlay.className = 'v2-gate';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'v2-gate-title');
    overlay.innerHTML = `
      <div class="v2-gate__backdrop"></div>
      <div class="v2-gate__modal">
        <p class="v2-gate__eyebrow">診断完了</p>
        <h2 id="v2-gate-title" class="v2-gate__title">診断結果の準備ができました</h2>
        <p class="v2-gate__lead">以下をご入力いただくと、背景の診断結果を表示します（すべて必須）。</p>
        <form id="v2-contact-form" class="v2-form" novalidate>
          <div class="v2-field">
            <label class="v2-label" for="v2-c-company">会社名 <span class="v2-req">必須</span></label>
            <input id="v2-c-company" class="v2-input" type="text" maxlength="100" autocomplete="organization" value="${esc(c.company)}" required>
          </div>
          <div class="v2-field">
            <label class="v2-label" for="v2-c-name">氏名 <span class="v2-req">必須</span></label>
            <input id="v2-c-name" class="v2-input" type="text" maxlength="50" autocomplete="name" value="${esc(c.name)}" required>
          </div>
          <div class="v2-field">
            <label class="v2-label" for="v2-c-email">会社メールアドレス <span class="v2-req">必須</span></label>
            <input id="v2-c-email" class="v2-input" type="email" maxlength="100" autocomplete="email" placeholder="you@company.co.jp" value="${esc(c.email)}" required>
            <p class="v2-field__error" id="v2-c-email-err" hidden>メールアドレスの形式をご確認ください。</p>
          </div>
          <p class="v2-note v2-contact__privacy">ご入力いただいた情報は、診断結果のご案内とサービスのご連絡に利用します。詳しくは<a href="${esc(CONFIG.privacyUrl)}" target="_blank" rel="noopener">プライバシーポリシー</a>をご確認ください。</p>
          <button type="submit" id="v2-c-submit" class="btn btn--primary btn--large btn--block" disabled>診断結果を見る</button>
        </form>
      </div>`;
    root().appendChild(overlay);
    document.body.classList.add('v2-gate-open');

    const form = overlay.querySelector('#v2-contact-form');
    const btn = overlay.querySelector('#v2-c-submit');
    const companyEl = overlay.querySelector('#v2-c-company');
    const nameEl = overlay.querySelector('#v2-c-name');
    const emailEl = overlay.querySelector('#v2-c-email');
    const emailErr = overlay.querySelector('#v2-c-email-err');
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
    const check = () => {
      btn.disabled = !(companyEl.value.trim() && nameEl.value.trim() && emailOk(emailEl.value));
    };
    form.addEventListener('input', check);
    emailEl.addEventListener('blur', () => {
      emailErr.hidden = !(emailEl.value.trim() && !emailOk(emailEl.value));
    });
    check();
    // フォーカスを最初の項目へ
    setTimeout(() => companyEl.focus(), 60);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!emailOk(emailEl.value)) { emailErr.hidden = false; return; }
      state.contact.company = companyEl.value.trim();
      state.contact.name = nameEl.value.trim();
      state.contact.email = emailEl.value.trim();
      analytics.once('contact_submit', { version: 'v2' }); // PIIは送らない
      maybeSubmit(state.scores);
      // 診断完了：一時保存をクリアして結果を表示
      clearProgress();
      overlay.remove();
      document.body.classList.remove('v2-gate-open');
      const sec = root().querySelector('.v2-result');
      if (sec) sec.classList.remove('is-gated');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function renderTypeHead(sc) {
    const act = getActionFor(sc);
    return `
      <div class="v2-type-head">
        <div class="v2-type-head__badge">あなたの組織タイプ</div>
        <h2 class="v2-type-head__name">${esc(sc.type.name)}</h2>
        <p class="v2-type-head__reason">${esc(sc.type.reason)}</p>
        ${act ? `<p class="v2-type-head__first"><strong>最初の一手</strong>　${esc(act.firstStep)}</p>` : ''}
      </div>`;
  }

  function renderReferenceHead(sc) {
    const reference = CONFIG.domains.filter((d) => !sc.domains[d.key].valid)
      .map((d) => `${d.label}（数値回答${sc.domains[d.key].numericCount}問）`);
    const act = getActionFor(sc);
    return `
      <div class="v2-type-head v2-type-head--reference">
        <div class="v2-type-head__badge">参考値を含む結果</div>
        <h2 class="v2-type-head__name">現在の回答にもとづく診断結果です</h2>
        <p class="v2-type-head__reason">次の観点は数値回答が3問未満のため<strong>参考値</strong>として表示しています：${esc(reference.join('、'))}。より正確な診断には、これらの観点の回答を増やすことをおすすめします。</p>
        ${act ? `<p class="v2-type-head__first"><strong>最初の一手</strong>　${esc(act.firstStep)}</p>` : ''}
      </div>`;
  }

  function renderImprove(act, sc) {
    const focusLabel = (act.key === 'interview') ? '面談後の行動'
      : (act.key === 'settled') ? '好事例の横展開'
      : domainLabel(act.key);
    // CTAは相談導線に集約（個別の予約URLは未設定のため重複ボタンを出さない）
    return `
      <div class="v2-block v2-improve">
        <h3 class="v2-block__title">改善の優先ポイント：${esc(focusLabel)}</h3>
        <div class="v2-plan">
          <div class="v2-plan__col"><div class="v2-plan__term">30日以内</div><div class="v2-plan__body">${esc(act.d30)}</div></div>
          <div class="v2-plan__col"><div class="v2-plan__term">60日以内</div><div class="v2-plan__body">${esc(act.d60)}</div></div>
          <div class="v2-plan__col"><div class="v2-plan__term">90日：確認指標</div><div class="v2-plan__body">${esc(act.d90)}</div></div>
        </div>
      </div>`;
  }

  function renderDontKnowList(sc) {
    const dk = CONFIG.questions.filter((q) => state.answers[q.id] === CONFIG.dontKnowValue);
    if (!dk.length) return '';
    const items = dk.map((q) => `<li>${esc(domainLabel(q.domain))}：${esc(q.text)}</li>`).join('');
    return `
      <div class="v2-block v2-dk-list">
        <h3 class="v2-block__title">今回「把握していない」とした項目（${dk.length}件）</h3>
        <p class="v2-note">ここを確認できると、診断の精度が上がります。</p>
        <ul class="v2-dk-list__ul">${items}</ul>
      </div>`;
  }

  /* ============================================================
     10. レーダーチャート（保留領域は点を打たず線で結ばない）
  ============================================================ */
  function drawRadar(canvas, sc) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    // 高解像度（Retina）対応：表示サイズ基準でバッキングストアをdpr倍にして鮮明に描画
    const dpr = window.devicePixelRatio || 1;
    const displaySize = Math.round(canvas.clientWidth || canvas.width || 440);
    canvas.width = displaySize * dpr;
    canvas.height = displaySize * dpr;
    canvas.style.width = displaySize + 'px';
    canvas.style.height = displaySize + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = displaySize, H = displaySize;
    const cx = W / 2, cy = H / 2;
    const radius = Math.min(cx, cy) * 0.6;
    const keys = CONFIG.domains.map((d) => d.key);
    const labels = CONFIG.domains.map((d) => d.label);
    const n = keys.length;
    ctx.clearRect(0, 0, W, H);
    const angle = (i) => (Math.PI * 2 * i / n) - Math.PI / 2;
    const pt = (i, r) => ({ x: cx + r * Math.cos(angle(i)), y: cy + r * Math.sin(angle(i)) });

    // グリッド
    for (let lv = 5; lv >= 1; lv--) {
      const r = radius * (lv / 5);
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const p = pt(i, r); i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
      ctx.closePath();
      ctx.strokeStyle = lv === 5 ? '#D0D8E0' : '#E8EDF2';
      ctx.lineWidth = lv === 5 ? 1.5 : 1;
      ctx.stroke();
    }
    // 軸
    for (let i = 0; i < n; i++) {
      const p = pt(i, radius);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = '#D0D8E0'; ctx.lineWidth = 1; ctx.stroke();
    }

    // 有効領域の点だけを結ぶ（保留は null）
    const pts = keys.map((k, i) => {
      const dm = sc.domains[k];
      if (!dm.valid) return null;
      return pt(i, radius * (dm.score / 100));
    });

    // 塗り・線（連続する有効点のみ結線。保留をまたぐ線は引かない）
    ctx.strokeStyle = '#2D8B92';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < n; i++) {
      const cur = pts[i];
      const nxt = pts[(i + 1) % n];
      if (cur && nxt) {
        ctx.beginPath(); ctx.moveTo(cur.x, cur.y); ctx.lineTo(nxt.x, nxt.y); ctx.stroke();
      }
    }
    // 点
    pts.forEach((p) => {
      if (!p) return;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#2D8B92'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    });

    // ラベル
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fs = Math.max(10, Math.floor(W / 34));
    keys.forEach((k, i) => {
      const p = pt(i, radius * 1.28);
      const dm = sc.domains[k];
      ctx.font = `700 ${fs}px 'Noto Sans JP', sans-serif`;
      ctx.fillStyle = '#2C3E50';
      ctx.fillText(labels[i], p.x, p.y - 7);
      ctx.font = `500 ${fs - 1}px 'Noto Sans JP', sans-serif`;
      ctx.fillStyle = dm.valid ? '#2D8B92' : '#9AA7B2';
      ctx.fillText(dm.valid ? `${dm.score}点` : '保留', p.x, p.y + 8);
    });
  }

  /* ============================================================
     11. 参考データ（任意・折りたたみ）
  ============================================================ */
  function renderReferenceSection() {
    const groups = CONFIG.referenceData.map((g) => {
      const fields = g.fields.map((f) => {
        const saved = state.refData[f.id] ?? '';
        if (f.type === 'select') {
          const opts = ['<option value="">未入力</option>']
            .concat(f.options.map((o) => `<option value="${esc(o)}"${o === saved ? ' selected' : ''}>${esc(o)}</option>`)).join('');
          return `<div class="v2-ref-field"><label class="v2-label">${esc(f.label)}</label><select class="v2-select" data-ref="${f.id}">${opts}</select></div>`;
        }
        const unit = f.unit ? `<span class="v2-ref-unit">${esc(f.unit)}</span>` : '';
        const note = f.note ? `<p class="v2-ref-note">${esc(f.note)}</p>` : '';
        const hint = f.type === 'percent' ? '0〜100' : '0以上の整数';
        return `<div class="v2-ref-field">
            <label class="v2-label">${esc(f.label)}</label>
            <div class="v2-ref-inputwrap"><input type="number" class="v2-input" data-ref="${f.id}" data-reftype="${f.type}" min="0"${f.type === 'percent' ? ' max="100"' : ''} step="${f.type === 'percent' ? 'any' : '1'}" placeholder="${hint}" value="${esc(saved)}">${unit}</div>
            ${note}
          </div>`;
      }).join('');
      return `<div class="v2-ref-group"><div class="v2-ref-group__title">${esc(g.title)}</div>${fields}</div>`;
    }).join('');
    return `
      <details class="v2-reference">
        <summary class="v2-reference__summary">参考データを入力する（任意・診断結果には影響しません）</summary>
        <div class="v2-reference__body">
          <p class="v2-note">対象期間と分母はラベルのとおりです。空欄と0は区別されます。割合は0〜100、人数は0以上の整数で入力してください。</p>
          ${groups}
        </div>
      </details>`;
  }

  function bindReferenceSection() {
    root().querySelectorAll('[data-ref]').forEach((el) => {
      el.addEventListener('change', () => {
        const id = el.dataset.ref;
        const type = el.dataset.reftype;
        let v = el.value;
        if (el.tagName === 'INPUT' && v !== '') {
          const num = Number(v);
          if (!Number.isFinite(num) || num < 0) { el.value = ''; v = ''; }
          else if (type === 'percent' && num > 100) { el.value = '100'; v = '100'; }
          else if (type === 'count' && !Number.isInteger(num)) { el.value = String(Math.round(num)); v = el.value; }
        }
        // 空欄はキー自体を削除して「0」と区別
        if (v === '') delete state.refData[id];
        else state.refData[id] = v;
      });
    });
  }

  /* ============================================================
     12. 詳細レポート（既定：ローカル詳細PDF。偽の送信成功は出さない）
  ============================================================ */
  function openReport() {
    analytics.once('report_form_open', { mode: CONFIG.flags.reportDelivery });
    if (CONFIG.flags.reportDelivery === 'local-pdf' || !CONFIG.flags.submitEnabled) {
      // 保存先が未整備のため連絡先は収集しない。詳細PDFを画面から取得。
      renderReportLocal();
    } else {
      renderReportEmail();
    }
  }

  function renderReportLocal() {
    // 既存結果を保持したまま、下部に詳細PDF取得＋任意の追加質問を表示
    const area = document.createElement('div');
    area.className = 'v2-block v2-report-local';
    area.innerHTML = `
      <h3 class="v2-block__title">社内共有用の詳細レポート</h3>
      <p class="v2-note">詳細レポートは画面から <strong>詳細PDF</strong> として取得できます。</p>
      ${renderExtraForm()}
      <button id="v2-dl-pdf" class="btn btn--accent btn--block">詳細PDFをダウンロード</button>
    `;
    const cta = root().querySelector('.v2-cta');
    cta.insertAdjacentElement('afterend', area);
    bindExtraForm();
    document.getElementById('v2-dl-pdf').addEventListener('click', () => {
      analytics.push('pdf_download_click', { pdf: 'detailed' });
      printDetailed();
    });
    document.getElementById('v2-report').disabled = true;
    area.scrollIntoView({ behavior: 'smooth' });
  }

  function renderReportEmail() {
    // メール送信方式（submitEnabled=true かつ GAS整備時）。本タスクでは既定で使わない。
    const area = document.createElement('div');
    area.className = 'v2-block v2-report-email';
    area.innerHTML = `
      <h3 class="v2-block__title">社内共有用の詳細レポートを受け取る</h3>
      <form id="v2-report-form" class="v2-form" novalidate>
        <div class="v2-field"><label class="v2-label">会社名</label><input class="v2-input" id="v2-rf-company" maxlength="100"></div>
        <div class="v2-field"><label class="v2-label">お名前</label><input class="v2-input" id="v2-rf-name" maxlength="50"></div>
        <div class="v2-field"><label class="v2-label">勤務先メール</label><input class="v2-input" id="v2-rf-email" type="email" maxlength="100"></div>
        <label class="v2-check"><input type="checkbox" id="v2-rf-agree"> <a href="${esc(CONFIG.privacyUrl)}" target="_blank" rel="noopener">プライバシーポリシー</a>に同意する（利用目的：診断結果の送付）</label>
        <label class="v2-check"><input type="checkbox" id="v2-rf-optin"> 今後の情報配信を受け取る（任意）</label>
        <button type="submit" class="btn btn--accent btn--block" id="v2-rf-submit">レポートを受け取る</button>
        <p id="v2-rf-status" class="v2-rf-status"></p>
      </form>`;
    root().querySelector('.v2-cta').insertAdjacentElement('afterend', area);
    // 省略：submitEnabled 運用時に sendV2 を呼ぶ。送信成功を確認するまで完了表示を出さない。
  }

  function renderExtraForm() {
    const eq = CONFIG.extraQuestions;
    const checks = (group, def) => def.options.map((o) => `
      <label class="v2-chip"><input type="${def.multiple ? 'checkbox' : 'radio'}" name="v2x-${group}" value="${esc(o)}"> ${esc(o)}</label>`).join('');
    return `
      <div class="v2-extra">
        <p class="v2-note">任意：社内共有の参考に、現状を教えてください（診断点には影響しません）。</p>
        <div class="v2-extra__group"><div class="v2-label">${esc(eq.issues.label)}</div><div class="v2-chips">${checks('issues', eq.issues)}</div></div>
        <div class="v2-extra__group"><div class="v2-label">${esc(eq.measures.label)}</div><div class="v2-chips">${checks('measures', eq.measures)}</div></div>
        <div class="v2-extra__group"><div class="v2-label">${esc(eq.consideration.label)}</div><div class="v2-chips">${checks('consideration', eq.consideration)}</div></div>
      </div>`;
  }

  function bindExtraForm() {
    root().querySelectorAll('input[name="v2x-issues"]').forEach((el) => el.addEventListener('change', () => {
      state.extra.issues = Array.from(root().querySelectorAll('input[name="v2x-issues"]:checked')).map((x) => x.value);
    }));
    root().querySelectorAll('input[name="v2x-measures"]').forEach((el) => el.addEventListener('change', () => {
      state.extra.measures = Array.from(root().querySelectorAll('input[name="v2x-measures"]:checked')).map((x) => x.value);
    }));
    root().querySelectorAll('input[name="v2x-consideration"]').forEach((el) => el.addEventListener('change', () => {
      const sel = root().querySelector('input[name="v2x-consideration"]:checked');
      state.extra.consideration = sel ? sel.value : '';
    }));
  }

  /* ============================================================
     13. PDF（印刷用画面を生成して window.print）
  ============================================================ */
  function printDetailed() {
    buildPrintArea(true);
    window.print();
  }

  function buildPrintArea() {
    const sc = state.scores;
    const area = document.getElementById('print-area');
    if (!area) return;
    const act = getActionFor(sc);
    const today = new Date();
    const dateStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日`;

    /* ---- P1 表紙＋総合サマリー ---- */
    const summary = sc.type
      ? `<p class="print-total">総合スコア <strong>${sc.displayTotal}</strong> / 100　｜　Stage ${sc.stage.level}（${esc(sc.stage.name)}）</p>
         <p>組織タイプ：<strong>${esc(sc.type.name)}</strong></p>
         <p>${esc(sc.type.reason)}</p>`
      : `<p class="print-total">総合スコア <strong>${sc.displayTotal}</strong> / 100（参考値を含む）　｜　Stage ${sc.stage.level}（${esc(sc.stage.name)}）</p>
         <p>回答が3問未満の観点は参考値（* 印）として算出に含めています。より正確な診断には、該当観点の回答を増やすことをおすすめします。</p>`;
    let html = `
      <div class="print-page">
        <p class="print-eyebrow">ASSESSMENT REPORT</p>
        <h1>キャリアオーナーシップ推進度診断　結果レポート</h1>
        <p class="print-meta">診断日：${dateStr}　／　業界：${esc(state.attr.industry)}　／　規模：${esc(state.attr.size)}　／　担当：${esc(state.attr.jobRole)}</p>
        ${summary}
        <p>回答できた割合：${sc.numericTotal} / ${CONFIG.scoring.totalQuestions}問</p>
        <div class="print-radar">${buildResultRadarSVG(sc)}</div>
        <p class="print-note">${esc(CONFIG.copy.resultDisclaimer)}　${esc(CONFIG.copy.provisionalNote)}</p>
      </div>`;

    /* ---- P2 観点別スコアの詳細 ---- */
    const domainRows = CONFIG.domains.map((d) => {
      const dm = sc.domains[d.key];
      if (!dm.valid && !dm.hasData) {
        return `<div class="print-dd">
          <div class="print-dd__head"><span class="print-dd__name">${esc(d.label)}</span><span class="print-dd__score print-dd__score--rsv">未測定</span></div>
          <p class="print-dd__desc">この観点は数値回答がなく、スコアを算出できませんでした。「把握していない」項目の確認から始めるとよいでしょう。</p>
        </div>`;
      }
      const refMark = dm.valid ? '' : '<span class="print-dd__refbadge">参考値</span>';
      const refNote = dm.valid ? '' : '（数値回答が3問未満のため参考値です）';
      return `<div class="print-dd">
        <div class="print-dd__head"><span class="print-dd__name">${esc(d.label)}${refMark}</span><span class="print-dd__score${dm.valid ? '' : ' print-dd__score--rsv'}">${dm.displayScore} / 100</span></div>
        <div class="print-bar"><span class="print-bar__fill" style="width:${dm.displayScore}%"></span></div>
        <p class="print-dd__desc">${esc(DOMAIN_NARRATIVE[d.key][scoreBand(dm.displayScore)])}${refNote}</p>
      </div>`;
    }).join('');
    html += `
      <div class="print-page">
        <h2>観点別スコアの詳細</h2>
        <p class="print-lead">6つの観点それぞれの現在地です。スコア帯に応じた一般的な見立てを添えています。</p>
        ${domainRows}
      </div>`;

    /* ---- P3 設問別の回答一覧 ---- */
    const scaleByVal = {};
    CONFIG.scaleOptions.forEach((o) => { scaleByVal[o.value] = o.label; });
    const visualValues = [6, 5, 4, 3, 2, 1]; // 左＝当てはまる 〜 右＝当てはまらない
    const qByDomain = CONFIG.domains.map((d) => {
      const qs = CONFIG.questions.filter((q) => q.domain === d.key);
      const rows = qs.map((q) => {
        const a = state.answers[q.id];
        let dots; let ansLabel;
        if (a === CONFIG.dontKnowValue) {
          dots = visualValues.map(() => '<span class="pdot"></span>').join('');
          ansLabel = '把握していない';
        } else {
          dots = visualValues.map((v) => `<span class="pdot${v === a ? ' pdot--on' : ''}"></span>`).join('');
          ansLabel = scaleByVal[a] || '―';
        }
        return `<tr>
          <td class="pq">${esc(q.text)}</td>
          <td class="pscale"><span class="pscale__end">当てはまる</span>${dots}<span class="pscale__end">当てはまらない</span></td>
          <td class="pans">${esc(ansLabel)}</td>
        </tr>`;
      }).join('');
      const dm = sc.domains[d.key];
      const sub = dm.valid ? `${dm.displayScore} / 100`
        : (dm.hasData ? `${dm.displayScore} / 100（参考値）` : '未測定');
      return `<h3 class="print-qh">${esc(d.label)}　<span class="print-qh__sub">観点スコア：${sub}</span></h3>
        <table class="print-qtable"><tbody>${rows}</tbody></table>`;
    }).join('');
    html += `
      <div class="print-page">
        <h2>設問別の回答一覧</h2>
        <p class="print-lead">各設問へのご回答です（左＝当てはまる 〜 右＝当てはまらない）。社内での認識合わせや、把握が難しかった項目の確認にお使いください。</p>
        ${qByDomain}
      </div>`;

    /* ---- P4 課題への取り組み施策例（一般論） ---- */
    const weak = CONFIG.domains.map((d) => ({ key: d.key, label: d.label, dm: sc.domains[d.key] }))
      .filter((x) => x.dm.hasData).sort((a, b) => a.dm.displayScore - b.dm.displayScore).slice(0, 2);
    const playHtml = weak.length ? weak.map((x) => {
      const pb = PLAYBOOK[x.key];
      const items = pb.items.map((it) => `
        <div class="print-play">
          <p class="print-play__title">${esc(it.title)}</p>
          <p class="print-play__line"><strong>目的：</strong>${esc(it.purpose)}</p>
          <p class="print-play__line"><strong>進め方の例：</strong>${esc(it.how)}</p>
          <p class="print-play__line"><strong>つまずきやすい点：</strong>${esc(it.pitfall)}</p>
        </div>`).join('');
      const refMark = x.dm.isReference ? '（参考値）' : '';
      return `<div class="print-playgroup">
        <h3>${esc(x.label)}（${x.dm.displayScore} / 100${refMark}）</h3>
        ${items}
        <p class="print-nodia">${esc(pb.nodia)}</p>
      </div>`;
    }).join('') : '<p>回答のある観点が少ないため、施策例の提示は控えています。まずは「把握していない」項目の整理から始めることをおすすめします。</p>';
    html += `
      <div class="print-page">
        <h2>課題への取り組み施策例</h2>
        <p class="print-lead">スコアの低い観点について、一般的な取り組み例をまとめました。いずれも一般的なベストプラクティスであり、自社の状況に合わせた調整が前提です。</p>
        ${playHtml}
      </div>`;

    /* ---- P5 次のアクション＆相談 ---- */
    const dk = CONFIG.questions.filter((q) => state.answers[q.id] === CONFIG.dontKnowValue)
      .map((q) => `<li>${esc(domainLabel(q.domain))}：${esc(q.text)}</li>`).join('');
    const checklist = [
      '経営と人事で「なぜキャリア自律を支援するのか」が共有されているか',
      '社員が使える制度・機会が棚卸しされ、実際に使われているかを確認できているか',
      '面談で決めた行動が、次回の面談で振り返られているか',
      '社員が自ら選んで行動する場が用意されているか',
      '取り組みの状況をデータで確認できているか',
    ].map((t) => `<li>${esc(t)}</li>`).join('');
    const focusLabel = (act && CONFIG.domains.find((d) => d.key === act.key)) ? domainLabel(act.key) : '';
    html += `
      <div class="print-page">
        <h2>次のアクション</h2>
        ${act ? `<h3>最初の一手</h3><p>${esc(act.firstStep)}</p>
          <h3>30・60・90日の進め方${focusLabel ? `（フォーカス：${esc(focusLabel)}）` : ''}</h3>
          <table class="print-table"><thead><tr><th>30日以内</th><th>60日以内</th><th>90日：確認指標</th></tr></thead>
          <tbody><tr><td>${esc(act.d30)}</td><td>${esc(act.d60)}</td><td>${esc(act.d90)}</td></tr></tbody></table>` : ''}
        <h3>社内で確認したいチェックリスト</h3>
        <ul class="print-check">${checklist}</ul>
        ${dk ? `<h3>把握していない項目（データ整備の優先候補）</h3><ul>${dk}</ul>` : ''}
        <h3>ご相談</h3>
        <p>自社の状況に合わせた進め方は、NODIAにご相談いただけます。（${esc(CONFIG.consultUrl)}）</p>
        <p class="print-note">${esc(CONFIG.copy.resultDisclaimer)}　${esc(CONFIG.copy.provisionalNote)}　施策例は一般的な取り組み例であり、効果を保証するものではありません。</p>
      </div>`;

    area.innerHTML = html;
    area.hidden = false;
  }

  /* ============================================================
     14. 送信（既定モック。送信成功を確認するまで完了表示を出さない）
  ============================================================ */
  function maybeSubmit(sc) {
    const payload = buildPayload(sc);
    window.__cosV2LastPayload = payload; // 検証用（PIIを含むためログのみ・外部送信とは別）

    // 送信条件：フラグON かつ 送信先URLが設定済みのときだけ。どちらか欠ければ送らない。
    if (!CONFIG.flags.submitEnabled || !CONFIG.gasEndpointV2) {
      if (console && console.debug) {
        console.debug('[cos-v2] submit skipped (disabled or endpoint unset). payload=', payload);
      }
      return;
    }

    // v1 と同方針の no-cors POST（別タブ v2_responses へ追記）。
    // text/plain にしてプリフライトを避ける（GAS側は e.postData.contents を JSON.parse）。
    try {
      analytics.push('submit_attempt', { version: 'v2' });
      fetch(CONFIG.gasEndpointV2, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      }).catch((err) => {
        if (console && console.warn) console.warn('[cos-v2] submit failed', err);
      });
    } catch (err) {
      if (console && console.warn) console.warn('[cos-v2] submit error', err);
    }
  }

  function buildPayload(sc) {
    const answers = {};
    CONFIG.questions.forEach((q) => { answers[q.id] = state.answers[q.id]; });
    return {
      token: CONFIG.sharedToken, // GAS側の V2_SHARED_TOKEN と照合
      questionSetVersion: CONFIG.questionSetVersion,
      scoringVersion: CONFIG.scoringVersion,
      sessionId: state.sessionId,
      attr: Object.assign({}, state.attr),
      contact: Object.assign({}, state.contact),
      answers,
      domainScores: CONFIG.domains.reduce((o, d) => {
        o[d.key] = sc.domains[d.key].valid ? sc.domains[d.key].score : null; return o;
      }, {}),
      numericTotal: sc.numericTotal,
      totalScore: sc.displayTotal,
      stage: sc.stage ? sc.stage.name : null,
      type: sc.type ? sc.type.name : null,
      extra: Object.assign({}, state.extra),
      refData: Object.assign({}, state.refData),
    };
  }

  /* ============================================================
     15. リセット
  ============================================================ */
  function resetAll() {
    state.attr = { industry: '', size: '', jobRole: '' };
    state.contact = { company: '', name: '', email: '' };
    state.answers = {};
    state.order = [];
    state.idx = 0;
    state.scores = null;
    state.extra = { issues: [], measures: [], consideration: '' };
    state.refData = {};
    state.sessionId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
    analytics.fired = {};
    clearProgress();
    document.body.classList.remove('v2-gate-open');
    const area = document.getElementById('print-area');
    if (area) { area.hidden = true; area.innerHTML = ''; }
    renderLP();
  }

  /* ============================================================
     16. 起動
  ============================================================ */
  function init() {
    const el = document.getElementById('v2-root');
    if (!el) return; // ルーターがv2でない場合は何もしない
    el.hidden = false;
    state.sessionId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));

    // リロード時の復元（sessionStorage・未完了の回答のみ）
    const saved = loadProgress();
    if (saved && saved.v === 1) {
      state.attr = Object.assign({ industry: '', size: '', jobRole: '' }, saved.attr || {});
      state.answers = saved.answers || {};
      const attrComplete = state.attr.industry && state.attr.size && state.attr.jobRole;
      const hasAnswers = Object.keys(state.answers).length > 0;
      if (saved.phase === 'question' && attrComplete) {
        state.order = CONFIG.questions.slice();
        state.idx = Math.min(Math.max(saved.idx | 0, 0), state.order.length - 1);
        renderQuestion();
        return;
      }
      if (saved.phase === 'attr' || hasAnswers) {
        renderAttr();
        return;
      }
    }
    renderLP();
  }

  window.COS_V2.init = init;

  // ルーターから呼ばれる。既に DOM ready ならすぐ、まだなら待つ。
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
