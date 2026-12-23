/**
 * 品質確認スクリプト: `npm test`
 * - Excel を再抽出して questions.json と完全一致するか
 * - 設問構造（40問・4択・正解1つ・URL）
 * - 受験モードの問題数
 * - 採点・年度別・カテゴリ別・ランク判定
 * - 途中保存／再開／回答変更／不正解のみ再受験（localStorage をモック）
 * - 受験者情報の検証、スプレッドシート記録（gas/Code.gs は Google 側の機能をモックして実行）
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";

// localStorage モック（storage.ts は window.localStorage を参照する）
const mem = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
};

const ROOT = join(__dirname, "..");
const XLSX = join(ROOT, "2026-2027年_人事採用労務・法改正理解度テスト.xlsx");
const JSON_PATH = join(ROOT, "src/data/editions/2026-2027/questions.json");

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    console.error(`  ✗ ${name}`);
    throw e;
  }
}

async function main() {
  const { currentEdition: edition } = await import("../src/data");
  const { getModes, questionIdsForMode } = await import("../src/lib/quiz/modes");
  const { scoreQuiz } = await import("../src/lib/quiz/scoring");
  const { getRank } = await import("../src/lib/quiz/rank");
  const storage = await import("../src/lib/quiz/storage");
  const { formatRate } = await import("../src/lib/utils");
  const { shareHref } = await import("../src/lib/share");
  type AnswerMap = import("../src/lib/quiz/scoring").AnswerMap;

  console.log("\n[データ]");
  test("Excel を再抽出した結果が questions.json と一致する", () => {
    const out = join(mkdtempSync(join(tmpdir(), "hrq-")), "q.json");
    execFileSync("python3", [join(ROOT, "scripts/extract_questions.py"), XLSX, out], { stdio: "pipe" });
    assert.deepEqual(JSON.parse(readFileSync(out, "utf8")), JSON.parse(readFileSync(JSON_PATH, "utf8")));
  });

  test("全40問（2026年26問・2027年以降14問）", () => {
    assert.equal(edition.questions.length, 40);
    assert.equal(edition.questions.filter((q) => q.year === 2026).length, 26);
    assert.equal(edition.questions.filter((q) => q.year === 2027).length, 14);
  });

  test("全設問の根拠資料に参照箇所があり、掲載終了したURLを使っていない", () => {
    const dead = ["content/001731743.pdf", "contents/002589798.pdf"];
    for (const q of edition.questions) {
      for (const s of q.sources) {
        assert.ok(s.locator, `${q.id} 参照箇所なし: ${s.title}`);
        assert.ok(!dead.some((d) => s.url.endsWith(d)), `${q.id} リンク切れ: ${s.url}`);
        // PDFへの直接リンクにはページ番号を付け、それ以外には付けない
        assert.equal(!!s.page, s.url.endsWith(".pdf"), `${q.id} ページ番号`);
      }
      assert.equal(new Set(q.sources.map((s) => s.url)).size, q.sources.length, `${q.id} URL重複`);
    }
  });

  test("設問IDと番号が一意で1〜40の連番", () => {
    assert.equal(new Set(edition.questions.map((q) => q.id)).size, 40);
    assert.deepEqual(
      edition.questions.map((q) => q.number),
      Array.from({ length: 40 }, (_, i) => i + 1),
    );
  });

  test("各設問に A〜D の4つの選択肢（空・重複なし）", () => {
    for (const q of edition.questions) {
      assert.deepEqual(q.choices.map((c) => c.key), ["A", "B", "C", "D"], q.id);
      assert.ok(q.choices.every((c) => c.text.length > 0), q.id);
      assert.equal(new Set(q.choices.map((c) => c.text)).size, 4, `${q.id} 選択肢重複`);
    }
  });

  test("各設問の正解は A〜D のいずれか1つ", () => {
    for (const q of edition.questions) {
      assert.equal(typeof q.answer, "string", q.id);
      assert.ok(["A", "B", "C", "D"].includes(q.answer), q.id);
    }
  });

  test("解説・カテゴリ・根拠資料（https URL）が存在する", () => {
    for (const q of edition.questions) {
      assert.ok(q.explanation.length > 10, q.id);
      assert.ok(q.category.length > 0, q.id);
      assert.ok(q.sources.length >= 1, q.id);
      for (const s of q.sources) assert.match(s.url, /^https:\/\/[^\s]+$/, `${q.id} ${s.url}`);
    }
  });

  test("問40は補足資料（雇用保険の適用拡大）を含む", () => {
    const q40 = edition.questions.find((q) => q.number === 40)!;
    assert.equal(q40.sources.length, 2);
    assert.equal(q40.sources[1].url, "https://www.mhlw.go.jp/web/t_doc?dataId=00tc8538&dataType=1&pageNo=1");
  });

  test("確定状況：2026年=施行済み、2027年以降=施行予定、問39=審議中", () => {
    for (const q of edition.questions) {
      const expected = q.id === "Q39" ? "under_review" : q.year === 2026 ? "enforced" : "scheduled";
      assert.equal(q.lawStatus, expected, q.id);
    }
  });

  console.log("\n[受験モード]");
  test("総合40問・2026年26問・2027年以降14問、想定時間", () => {
    const modes = getModes(edition);
    assert.deepEqual(
      modes.map((m) => [m.id, m.questionCount]),
      [
        ["all", 40],
        ["group:2026", 26],
        ["group:2027", 14],
      ],
    );
    assert.deepEqual(modes[0].minutes, { min: 15, max: 20 });
    assert.equal(questionIdsForMode(edition, "group:2026").length, 26);
    assert.ok(questionIdsForMode(edition, "group:2027").every((id) => edition.questions.find((q) => q.id === id)!.year === 2027));
  });

  console.log("\n[採点]");
  const allIds = questionIdsForMode(edition, "all");
  const correctAll: AnswerMap = Object.fromEntries(edition.questions.map((q) => [q.id, q.answer]));
  const wrongOf = (k: string) => (k === "A" ? "B" : "A") as "A" | "B";

  test("全問正解 → 40/40・100%・S", () => {
    const r = scoreQuiz(edition, allIds, correctAll);
    assert.equal(r.correct, 40);
    assert.equal(r.rate, 100);
    assert.equal(r.rank.id, "S");
    assert.equal(r.weakCategories.length, 0);
  });

  test("全問未回答 → 未回答40・0%・D", () => {
    const r = scoreQuiz(edition, allIds, {});
    assert.equal(r.unanswered, 40);
    assert.equal(r.correct + r.incorrect, 0);
    assert.equal(r.rank.id, "D");
    assert.equal(r.incorrectIds.length, 0);
  });

  test("混在ケース：奇数問正解・偶数問不正解・40問目未回答", () => {
    const ans: AnswerMap = {};
    for (const q of edition.questions) {
      if (q.number === 40) continue;
      ans[q.id] = q.number % 2 === 1 ? q.answer : wrongOf(q.answer);
    }
    const r = scoreQuiz(edition, allIds, ans);
    assert.equal(r.correct, 20);
    assert.equal(r.incorrect, 19);
    assert.equal(r.unanswered, 1);
    assert.equal(r.rate, 50);
    assert.equal(r.total, r.correct + r.incorrect + r.unanswered);

    // 年度別：独立に再計算して照合
    for (const g of r.byYearGroup) {
      const qs = edition.questions.filter((q) => q.yearGroupId === g.key);
      const c = qs.filter((q) => ans[q.id] === q.answer).length;
      assert.equal(g.total, qs.length);
      assert.equal(g.correct, c);
      assert.equal(g.rate, Math.round((c / qs.length) * 1000) / 10);
    }
    // カテゴリ別：合計が一致し、各カテゴリの正答数が一致
    assert.equal(r.byCategory.reduce((s, c) => s + c.total, 0), 40);
    for (const c of r.byCategory) {
      const qs = edition.questions.filter((q) => q.category === c.key);
      assert.equal(c.total, qs.length, c.key);
      assert.equal(c.correct, qs.filter((q) => ans[q.id] === q.answer).length, c.key);
    }
    // 復習すべき分野は70%未満で昇順
    assert.ok(r.weakCategories.every((c) => c.rate < 70));
    for (let i = 1; i < r.weakCategories.length; i++) assert.ok(r.weakCategories[i - 1].rate <= r.weakCategories[i].rate);
  });

  test("ランク境界（正答率ベース）", () => {
    assert.equal(getRank(90).id, "S");
    assert.equal(getRank(89.9).id, "A");
    assert.equal(getRank(80).id, "A");
    assert.equal(getRank(79.9).id, "B");
    assert.equal(getRank(70).id, "B");
    assert.equal(getRank(69.9).id, "C");
    assert.equal(getRank(60).id, "C");
    assert.equal(getRank(59.9).id, "D");
    // 14問中13問 = 92.9% → S（得点ではなく正答率で判定）
    const ids = questionIdsForMode(edition, "group:2027");
    const ans: AnswerMap = Object.fromEntries(ids.map((id, i) => {
      const q = edition.questions.find((x) => x.id === id)!;
      return [id, i === 0 ? wrongOf(q.answer) : q.answer];
    }));
    const r = scoreQuiz(edition, ids, ans);
    assert.equal(r.rate, 92.9);
    assert.equal(r.rank.id, "S");
  });

  test("正答率は整数で表示し、ランク基準を実際より上に見せない", () => {
    assert.deepEqual([0, 17.5, 21.4, 85.7, 92.9, 100].map(formatRate), ["0", "18", "21", "86", "93", "100"]);
    assert.deepEqual([59.5, 69.6, 79.9, 89.7, 99.6].map(formatRate), ["59", "69", "79", "89", "99"]);
  });

  test("SNSシェア：各SNSの投稿画面にURLと文章を正しく渡す", () => {
    const url = "https://example.com";
    assert.equal(new URL(shareHref("linkedin", url, "")).searchParams.get("url"), url);
    assert.equal(new URL(shareHref("facebook", url, "")).searchParams.get("u"), url);
    const x = new URL(shareHref("x", url, "正答率80%・ランクA & more"));
    assert.equal(x.searchParams.get("text"), "正答率80%・ランクA & more");
    assert.equal(x.searchParams.get("url"), url);
  });

  console.log("\n[保存・再開・再受験]");
  test("途中保存 → 再読込で再開、回答変更が反映される", () => {
    mem.clear();
    const valid = new Set(allIds);
    const s = storage.createSession(edition.id, "group:2026", questionIdsForMode(edition, "group:2026"));
    storage.saveSession({ ...s, answers: { Q01: "B" }, currentIndex: 5, flagged: ["Q03"] });
    let loaded = storage.loadSession(edition.id, valid)!;
    assert.equal(loaded.currentIndex, 5);
    assert.equal(loaded.answers.Q01, "B");
    assert.deepEqual(loaded.flagged, ["Q03"]);
    storage.saveSession({ ...loaded, answers: { ...loaded.answers, Q01: "A" } });
    loaded = storage.loadSession(edition.id, valid)!;
    assert.equal(loaded.answers.Q01, "A");
  });

  test("壊れた保存データ・未知IDは安全に除外される", () => {
    const valid = new Set(allIds);
    mem.set(`hr-law-quiz:${edition.id}:session`, "{not json");
    assert.equal(storage.loadSession(edition.id, valid), null);
    const s = storage.createSession(edition.id, "all", allIds);
    storage.saveSession({ ...s, answers: { Q01: "Z" as never, Q99: "A" }, currentIndex: 999 });
    const loaded = storage.loadSession(edition.id, valid)!;
    assert.deepEqual(loaded.answers, {});
    assert.equal(loaded.currentIndex, 39);
  });

  test("提出 → 結果保存・セッション破棄 → 不正解のみで再受験", () => {
    mem.clear();
    const valid = new Set(allIds);
    const s = storage.createSession(edition.id, "all", allIds);
    const ans: AnswerMap = { ...correctAll, Q02: wrongOf(edition.questions[1].answer), Q10: wrongOf(edition.questions[9].answer) };
    delete ans.Q05;
    storage.saveResult(edition.id, { ...s, answers: ans });
    storage.clearSession(edition.id);
    assert.equal(storage.loadSession(edition.id, valid), null);

    const saved = storage.loadResult(edition.id, valid)!;
    const r = scoreQuiz(edition, saved.questionIds, saved.answers);
    assert.deepEqual(r.incorrectIds, ["Q02", "Q10"]);
    assert.equal(r.unanswered, 1);

    const retry = storage.createSession(edition.id, "retry", r.incorrectIds);
    assert.deepEqual(storage.loadSession(edition.id, valid)!.questionIds, ["Q02", "Q10"]);
    const rr = scoreQuiz(edition, retry.questionIds, correctAll);
    assert.equal(rr.total, 2);
    assert.equal(rr.rate, 100);
  });

  console.log("\n[受験者情報・スプレッドシート記録]");
  const { normalizeRespondent, validateRespondent } = await import("../src/lib/quiz/respondent");
  const { parseSubmission, buildRecord } = await import("../src/lib/server/result-record");
  const person = { company: "株式会社テスト", email: "taro@example.co.jp", name: "山田 太郎" };

  test("受験者情報：必須・形式・フリーメールを検査する", () => {
    const check = (o: object) => Object.keys(validateRespondent(normalizeRespondent({ ...person, ...o })));
    assert.deepEqual(check({}), []);
    assert.deepEqual(check({ email: " Ｔａｒｏ@Example.co.jp " }), []);
    assert.deepEqual(check({ company: "　", name: "" }), ["company", "name"]);
    for (const email of ["", "taro", "taro@", "taro@example", "a b@example.com", "x@gmail.com", "x@yahoo.co.jp", "x@docomo.ne.jp"])
      assert.deepEqual(check({ email }), ["email"], email);
    assert.deepEqual(check({ company: "あ".repeat(101) }), ["company"]);
    assert.deepEqual(Object.keys(validateRespondent(normalizeRespondent(null))), ["company", "email", "name"]);
  });

  const body = {
    submissionId: "test-0001-abcd",
    mode: "group:2027",
    questionIds: questionIdsForMode(edition, "group:2027"),
    answers: { ...correctAll, Q27: wrongOf(edition.questions[26].answer), Q40: "Z" },
    respondent: person,
  };
  const recordOf = (b: object) => {
    const p = parseSubmission(edition, b);
    assert.ok(p.ok);
    return buildRecord(edition, p.submission);
  };

  test("不正な送信データを拒否する", () => {
    for (const bad of [
      null,
      {},
      { ...body, submissionId: "x" },
      { ...body, mode: "group:1999" },
      { ...body, questionIds: ["Q99"] },
      { ...body, questionIds: ["Q01", "Q01"] },
      { ...body, respondent: { ...person, email: "x@gmail.com" } },
    ])
      assert.equal(parseSubmission(edition, bad).ok, false);
  });

  test("サーバー側で採点した記録を作る（受験していない年度は空欄）", () => {
    const r = Object.fromEntries(recordOf(body).map((c) => [c.header, c.value]));
    assert.equal(r["得点"], 12);
    assert.equal(r["満点"], 14);
    assert.equal(r["正答率（%）"], 85.7);
    assert.equal(r["ランク"], "A");
    assert.equal(r["2026年の正答率（%）"], "");
    assert.equal(r["2027年以降の正答率（%）"], 85.7);
    assert.equal(r["不正解の設問"], "問27");
    assert.equal(r["未回答の設問"], "問40");
  });

  test("Apps Script：合言葉の確認・追記・重複防止・列の並べ替え・数式の無害化", () => {
    const grid: unknown[][] = [];
    const cell = (r: number, c: number, v?: unknown) => {
      while (grid.length < r) grid.push([]);
      if (v !== undefined) grid[r - 1][c - 1] = v;
      return grid[r - 1][c - 1] ?? "";
    };
    const sheet = {
      getLastColumn: () => Math.max(0, ...grid.map((r) => r.length)),
      getLastRow: () => grid.length,
      setFrozenRows: () => {},
      getRange: (r: number, c: number, nr = 1, nc = 1) => {
        const range = {
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(r + i, c + j))),
          setValues: (v: unknown[][]) => {
            v.forEach((row, i) => row.forEach((x, j) => cell(r + i, c + j, x)));
            return range;
          },
          setValue: (v: unknown) => {
            cell(r, c, v);
            return range;
          },
          setFontWeight: () => range,
          setNumberFormat: () => range,
        };
        return range;
      },
    };
    let created = false;
    const book = {
      getId: () => "book",
      getSheetByName: () => (created ? sheet : null),
      insertSheet: () => {
        created = true;
        return sheet;
      },
    };
    const props = new Map<string, string>();
    const ctx = vm.createContext({
      console: { log: () => {}, error: () => {} },
      SpreadsheetApp: { getActiveSpreadsheet: () => book, openById: () => book, flush: () => {} },
      PropertiesService: {
        getScriptProperties: () => ({
          getProperty: (k: string) => props.get(k) ?? null,
          setProperty: (k: string, v: string) => props.set(k, v),
        }),
      },
      Utilities: { getUuid: () => "11111111-2222-3333-4444-555555555555" },
      LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
      ContentService: {
        MimeType: { JSON: "json" },
        createTextOutput: (t: string) => ({ setMimeType: () => t }),
      },
    });
    vm.runInContext(readFileSync(join(ROOT, "gas/Code.gs"), "utf8"), ctx);
    const post = (o: object) => {
      const contents = JSON.stringify(o);
      return JSON.parse(vm.runInContext(`doPost({ postData: { contents: ${JSON.stringify(contents)} } })`, ctx));
    };
    const at = (row: number, h: string) => grid[row][grid[0].indexOf(h)];

    assert.equal(post({ secret: "x", submissionId: "a", record: [] }).error, "unauthorized");
    vm.runInContext("setup()", ctx);
    const secret = props.get("SECRET")!;
    assert.equal(post({ secret: "x", submissionId: "a", record: [] }).error, "unauthorized");

    const record = recordOf({ ...body, respondent: { ...person, company: "=IMPORTXML(1)" } });
    assert.deepEqual(post({ secret, submissionId: "id-1", record }), { ok: true, duplicate: false });
    assert.equal(at(1, "会社名"), "'=IMPORTXML(1)");
    assert.equal(at(1, "得点"), 12);

    // シートは先頭の ' を取り除いた値を返すため、それを再現してから再送する
    grid[1] = grid[1].map((v) => (typeof v === "string" ? v.replace(/^'/, "") : v));
    assert.equal(post({ secret, submissionId: "id-1", record }).duplicate, true);
    assert.equal(grid.length, 2);

    // 列を逆順に並べ替えても正しい列に入る
    grid.forEach((r) => r.reverse());
    assert.equal(post({ secret, submissionId: "id-2", record }).duplicate, false);
    assert.equal(at(2, "氏名"), "'山田 太郎");
    assert.equal(at(2, "ランク"), "'A");
  });

  test("結果の記録状況を保存でき、別の受験結果は書き換えない", () => {
    mem.clear();
    const valid = new Set(allIds);
    const saved = storage.saveResult(edition.id, storage.createSession(edition.id, "all", allIds));
    assert.ok(saved.submissionId);
    assert.equal(storage.loadResult(edition.id, valid)!.unlockedAt, undefined);
    storage.updateResult(edition.id, "別の日時", { record: "sent" });
    assert.equal(storage.loadResult(edition.id, valid)!.record, undefined);
    storage.updateResult(edition.id, saved.submittedAt, { record: "sent", unlockedAt: "2026-12-21T00:00:00Z" });
    assert.equal(storage.loadResult(edition.id, valid)!.record, "sent");
  });

  const { POST } = await import("../src/app/api/results/route");
  const call = async (b: unknown, origin = "https://quiz.example") => {
    const res = await POST(
      new Request("https://quiz.example/api/results", {
        method: "POST",
        headers: { origin, host: "quiz.example" },
        body: typeof b === "string" ? b : JSON.stringify(b),
      }),
    );
    return { status: res.status, body: await res.json() };
  };
  const realFetch = globalThis.fetch;
  const realError = console.error;
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  const logs: string[] = [];
  let upstream: () => Response = () => Response.json({ ok: true });
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init.body)) });
    return upstream();
  }) as typeof fetch;
  console.error = (...a: unknown[]) => void logs.push(a.join(" "));
  delete process.env.SHEETS_WEBHOOK_URL;
  delete process.env.SHEETS_WEBHOOK_SECRET;
  const unset = await call(body);
  process.env.SHEETS_WEBHOOK_URL = "https://sheet.example/exec";
  process.env.SHEETS_WEBHOOK_SECRET = "s3cret";
  const foreign = await call(body, "https://evil.example");
  const broken = await call("{");
  const huge = await call("x".repeat(20_001));
  const badEmail = await call({ ...body, respondent: { ...person, email: "x@gmail.com" } });
  const sentBeforeValid = sent.length;
  const success = await call(body);
  upstream = () => Response.json({ ok: false, error: "unauthorized" });
  const rejected = await call(body);
  upstream = () => new Response("<html>login</html>");
  const html = await call(body);
  upstream = () => {
    throw new TypeError("network");
  };
  const offline = await call(body);
  globalThis.fetch = realFetch;
  console.error = realError;

  test("記録API：成功・未設定・他サイト・不正入力・記録先エラーを正しく返す", () => {
    assert.equal(unset.status, 503);
    assert.equal(foreign.status, 403);
    assert.equal(broken.status, 400);
    assert.equal(huge.status, 413);
    assert.equal(badEmail.status, 400);
    assert.ok(badEmail.body.fields.email);
    assert.equal(sentBeforeValid, 0);
    assert.deepEqual(success, { status: 200, body: { ok: true } });
    assert.equal(sent[0].url, "https://sheet.example/exec");
    assert.equal(sent[0].body.secret, "s3cret");
    assert.equal(sent[0].body.submissionId, body.submissionId);
    for (const r of [rejected, html, offline]) assert.equal(r.status, 502);
    // ログに個人情報や合言葉を出さない
    assert.ok(logs.length >= 4);
    assert.ok(!/taro|山田|株式会社テスト|s3cret/.test(logs.join("\n")));
  });

  console.log(`\nすべてのテストに合格しました（${passed}件）\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
