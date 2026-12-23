#!/usr/bin/env python3
"""
Excel（問題／正解・解説シート）から設問データを抽出し、JSONとして出力する。

使い方:
  python3 scripts/extract_questions.py \
      "2026-2027年_人事採用労務・法改正理解度テスト.xlsx" \
      src/data/editions/2026-2027/questions.json

方針:
- 設問文・選択肢・正解・解説はExcelの値をそのまま保持する（加工しない）。
- 根拠資料URLはセルの表示文字列ではなく、ハイパーリンクの実際のリンク先を取得する。
- 「正解・解説」シートの表末尾にある補足資料行（例: 問40の補足資料）も該当設問の sources に追加する。
- 整合性チェック（40問・4択・正解A〜D・正解の選択肢文言が一致）に失敗した場合は終了コード1。
"""
import json
import re
import sys
from pathlib import Path

import openpyxl

CHOICE_KEYS = ["A", "B", "C", "D"]


def text(v):
    return None if v is None else str(v).strip()


def main(xlsx_path: str, out_path: str) -> int:
    wb = openpyxl.load_workbook(xlsx_path)  # 数式ではなく元値を読む（正解列は固定値）
    q_ws = wb["問題"]
    a_ws = wb["正解・解説"]

    # ---- 問題シート ----
    questions = {}
    for row in q_ws.iter_rows(min_row=9):
        no = row[1].value  # B列
        if not isinstance(no, int):
            continue
        questions[no] = {
            "number": no,
            "year": int(row[2].value),
            "category": text(row[3].value),
            "question": text(row[4].value),
            "choices": [
                {"key": k, "text": text(row[5 + i].value)} for i, k in enumerate(CHOICE_KEYS)
            ],
        }

    # ---- 正解・解説シート ----
    answers = {}
    supplements = []
    for row in a_ws.iter_rows(min_row=9):
        no = row[1].value
        src_cell = row[9]  # J列
        if isinstance(no, int):
            answers[no] = {
                "year": int(row[2].value),
                "category": text(row[3].value),
                "answer": text(row[5].value),
                "answerText": text(row[7].value),
                "explanation": text(row[8].value),
                "sources": [
                    {
                        "title": text(src_cell.value),
                        "url": src_cell.hyperlink.target if src_cell.hyperlink else None,
                    }
                ],
            }
        elif src_cell.value and src_cell.hyperlink:
            label = text(row[8].value) or ""
            supplements.append(
                {"label": label, "title": text(src_cell.value), "url": src_cell.hyperlink.target}
            )

    # 補足資料（「問40の補足資料：…」）を対象設問に紐付け
    for sup in supplements:
        m = re.search(r"問(\d+)", sup["label"])
        if not m:
            print(f"[WARN] 紐付け先不明の補足資料: {sup}", file=sys.stderr)
            continue
        no = int(m.group(1))
        note = sup["label"].split("：", 1)[1] if "：" in sup["label"] else None
        answers[no]["sources"].append(
            {"title": sup["title"], "url": sup["url"], "note": note, "supplementary": True}
        )

    # ---- 結合と検証 ----
    errors = []
    out = []
    for no in sorted(questions):
        q = questions[no]
        a = answers.get(no)
        if a is None:
            errors.append(f"問{no}: 正解・解説シートに対応行がありません")
            continue
        if (q["year"], q["category"]) != (a["year"], a["category"]):
            errors.append(f"問{no}: 年度/分野が両シートで不一致")
        if a["answer"] not in CHOICE_KEYS:
            errors.append(f"問{no}: 正解が A〜D ではありません ({a['answer']})")
        else:
            correct_text = q["choices"][CHOICE_KEYS.index(a["answer"])]["text"]
            if correct_text != a["answerText"]:
                errors.append(f"問{no}: 正解の選択肢文言が一致しません")
        if any(not c["text"] for c in q["choices"]):
            errors.append(f"問{no}: 空の選択肢があります")
        for s in a["sources"]:
            if not s["url"]:
                errors.append(f"問{no}: 根拠資料のリンク先URLがありません")

        out.append(
            {
                "id": f"Q{no:02d}",
                "number": no,
                "year": q["year"],
                "category": q["category"],
                "question": q["question"],
                "choices": q["choices"],
                "answer": a["answer"],
                "explanation": a["explanation"],
                "sources": a["sources"],
            }
        )

    if len(out) != 40:
        errors.append(f"設問数が40ではありません ({len(out)})")

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "source": Path(xlsx_path).name,
        "questions": out,
    }
    Path(out_path).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    by_year = {}
    for q in out:
        by_year[q["year"]] = by_year.get(q["year"], 0) + 1
    print(f"OK: {len(out)}問を書き出しました -> {out_path} 年度別: {by_year}")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1], sys.argv[2]))
