"""卷面词框重识：文字层坏掉、旧 OCR 认错字、字距散裂（m ark、si ngl e）的页，用 tesseract 对 300dpi 渲染图重新识别。

tesseract 直接给每个词的像素框，换算成 PDF 点后交给 repair_all_recognition.assemble_from_raw_items 分行、断句。
只有新结果的生词率明显更低、字母数没有明显变少（双层叠影页除外）时才替换这一页。替换后：
  - trans/<id>.json、gloss/<id>.json：新句子按字母相同或相似度 ≥ 0.9 继承旧句的译文和本句义（本句义只留新句里还有的词）；
  - explain/<id>.json：重新定位 locate.words；定位句是旧碎词时换成新页面上的原文。

用法：
  python3 -I scripts/retess_pages.py --root public/papers --auto            生词率 > 3% 的页全部试一遍
  python3 -I scripts/retess_pages.py --root public/papers cet4-2026-06-1:4  只做这几页
  加 --dry-run 只打印，不写文件。中文说明页要 chi_sim 语言包（TESSDATA_PREFIX 指向放 eng + chi_sim 的目录）。
"""
import argparse
import csv
import difflib
import io
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

import fitz

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pdf_words as PW  # noqa: E402
import repair_all_recognition as RAR  # noqa: E402
import structure_explanations as SE  # noqa: E402
from trans_key import trans_key  # noqa: E402

DPI = 300
ALPHA_RE = re.compile(r"[A-Za-z][A-Za-z'’\-]*")


def alpha_tokens(page):
    return [w[0] for w in page["w"] if ALPHA_RE.fullmatch(w[0]) and len(w[0]) > 1]


def bad_rate(page, vocab):
    toks = alpha_tokens(page)
    if not toks:
        return 0.0, 0
    bad = sum(not PW.known(re.sub(r"(['’]s|n['’]t)$", "", t), vocab) for t in toks)
    return bad / len(toks), sum(len(t) for t in toks)


def tess_items(pdf_page, width, height, langs):
    pix = pdf_page.get_pixmap(dpi=DPI)
    out = subprocess.run(
        ["tesseract", "stdin", "stdout", "-l", langs, "--psm", "3", "tsv"],
        input=pix.tobytes("png"), capture_output=True, check=True,
    ).stdout.decode("utf-8", "replace")
    sx, sy = width / pix.width, height / pix.height
    items = []
    for r in csv.DictReader(io.StringIO(out), delimiter="\t", quoting=csv.QUOTE_NONE):
        txt = (r.get("text") or "").strip()
        if r["level"] != "5" or not txt or float(r["conf"]) < 0:
            continue
        x0, y0 = int(r["left"]) * sx, int(r["top"]) * sy
        x1, y1 = x0 + int(r["width"]) * sx, y0 + int(r["height"]) * sy
        masked = RAR.OPTION_RE.sub(lambda m: " " * len(m.group()), txt)
        n = max(len(txt), 1)
        subs = [
            [m.group(0), x0 + (x1 - x0) * m.start() / n, y0, x0 + (x1 - x0) * m.end() / n, y1]
            for m in RAR.TOKEN_RE.finditer(masked)
        ]
        items.append({"text": txt, "x0": x0, "y0": y0, "x1": x1, "y1": y1, "subs": subs})
    return items


def letters(s):
    return re.sub(r"[^a-z]", "", s.lower())


def inherit(old_sents, new_sents, table, merge):
    """old_sents 的条目搬到 new_sents 的键上。旧句常被拆成 m ark、si ngl e，所以只比字母：
    去掉空格标点后相同，或相似度 ≥ 0.9。merge(old_val, new_text) 返回要写的值或 None"""
    olds = [(letters(s), table[trans_key(s)]) for s in old_sents if table.get(trans_key(s))]
    olds = [(L, v) for L, v in olds if len(L) >= 8]
    exact = dict(olds)
    n = 0
    for s in new_sents:
        k, L = trans_key(s), letters(s)
        if k in table or len(L) < 8:
            continue
        v = exact.get(L)
        if v is None:
            for oL, ov in olds:
                sm = difflib.SequenceMatcher(None, L, oL, autojunk=False)
                if sm.real_quick_ratio() >= 0.9 and sm.quick_ratio() >= 0.9 and sm.ratio() >= 0.9:
                    v = ov
                    break
        val = merge(v, s) if v is not None else None
        if val:
            table[k] = val
            n += 1
    return n


def coverage(old_pg, new_pg, vocab, pad=3.0):
    """旧页认得的词（≥3 个字母）的中心有多少落在新词框里：OCR 漏掉一段时这个比例会掉下来
    （叠影、碎词仍落在新词框内；中文乱码不算）"""
    old = [w for w in old_pg["w"] if ALPHA_RE.fullmatch(w[0]) and len(w[0]) >= 3 and PW.known(w[0].lower(), vocab)]
    if not old:
        return 1.0
    boxes = [(w[1] - pad, w[2] - pad, w[3] + pad, w[4] + pad) for w in new_pg["w"]]
    hit = 0
    for w in old:
        cx, cy = (w[1] + w[3]) / 2, (w[2] + w[4]) / 2
        hit += any(x0 <= cx <= x1 and y0 <= cy <= y1 for x0, y0, x1, y1 in boxes)
    return hit / len(old)


def clean_quote(quote, pages, page_no):
    """解析里的定位句是按旧词框抄的（可能是 m ark 这种碎词）：按字母在新页面句子里找回干净原文"""
    q = letters(quote)
    if len(q) < 12:
        return None
    order = [page_no - 1] if page_no else []
    order += [i for i in range(len(pages)) if i not in order]
    for pi in order:
        text = " ".join(pages[pi]["s"])
        pos = [i for i, c in enumerate(text) if c.isalpha()]
        L = "".join(text[i].lower() for i in pos)
        at = L.find(q)
        if at < 0:
            m = difflib.SequenceMatcher(None, L, q, autojunk=False).find_longest_match(0, len(L), 0, len(q))
            if m.size < 0.7 * len(q):
                continue
            at = max(0, m.a - m.b)
        end = min(len(pos), at + len(q)) - 1
        if end <= at:
            continue
        a, b = pos[at], pos[end] + 1
        # OCR 改掉多出或缺的字母后长度对不上：首尾扩到整词
        while a > 0 and text[a - 1].isalpha():
            a -= 1
        while b < len(text) and text[b].isalpha():
            b += 1
        return text[a:b]
    return None


def keep_gloss(g, s):
    words = {w.lower() for w in RAR.TOKEN_RE.findall(s)}
    kept = {w: v for w, v in g.items() if w.lower() in words}
    return kept or None


def relocate(edata, pages, changed):
    moved = lost = 0
    for q in (edata.get("questions") or {}).values():
        loc = (q.get("fields") or {}).get("locate") or {}
        if not loc.get("quote") or not loc.get("words"):
            continue
        hint = {loc["page"]} if loc.get("page") else None
        hit = SE.find_quote_on_pages(loc["quote"], pages, hint_pages=hint) \
            or SE.find_quote_on_pages(loc["quote"], pages)
        if (not hit or hit[2] == "partial") and loc.get("page") in changed:
            cq = clean_quote(loc["quote"], pages, loc.get("page"))
            chit = cq and SE.find_quote_on_pages(cq, pages, hint_pages=hint)
            if chit and (not hit or chit[2] != "partial"):
                hit = chit
                loc["quote"] = cq
        if hit:
            if [loc.get("page"), loc.get("words")] != [hit[0], hit[1]]:
                loc["page"], loc["words"] = hit[0], hit[1]
                moved += 1
        elif loc.get("page") in changed:
            loc.pop("words")
            lost += 1
    return moved, lost


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pages", nargs="*", help="id:页码（1 起）")
    ap.add_argument("--root", default=str(RAR.PAPERS_DIR))
    ap.add_argument("--auto", action="store_true")
    ap.add_argument("--threshold", type=float, default=0.03)
    ap.add_argument("--langs", default="eng+chi_sim")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    root = Path(a.root)
    vocab = PW.load_vocab()

    want: dict[str, set[int] | None] = {}
    for p in a.pages:
        pid, _, pg = p.partition(":")
        want.setdefault(pid, set()).add(int(pg))
    if a.auto:
        for wf in sorted((root / "pdf").glob("*.words.json")):
            want.setdefault(wf.name[: -len(".words.json")], None)

    total = 0
    for pid, pages in sorted(want.items()):
        wf, pdf = root / "pdf" / f"{pid}.words.json", root / "pdf" / f"{pid}.pdf"
        if not wf.exists() or not pdf.exists():
            continue
        wdata = json.loads(wf.read_text("utf-8"))
        doc = fitz.open(pdf)
        changed: list[int] = []
        old_s: list[str] = []
        new_s: list[str] = []
        for pi, pg in enumerate(wdata["pages"]):
            if pi >= len(doc):
                break
            old_bad, old_letters = bad_rate(pg, vocab)
            if pages is not None and (pi + 1) not in pages:
                continue
            if pages is None and (old_bad <= a.threshold or len(alpha_tokens(pg)) < 40):
                continue
            new_pg = RAR.assemble_from_raw_items(tess_items(doc[pi], pg["width"], pg["height"], a.langs), pg["width"], pg["height"], vocab)
            new_bad, new_letters = bad_rate(new_pg, vocab)
            # 双层叠影页（同一行文字出现两遍）旧字母数虚高一倍，新结果干净时允许字母数减半
            cov = coverage(pg, new_pg, vocab)
            ok = new_bad <= old_bad * 0.5 and cov >= 0.9 and (
                new_letters >= old_letters * 0.9 or (new_bad <= 0.02 and new_letters >= old_letters * 0.4)
            )
            print(f"{pid} p{pi + 1}: 生词率 {old_bad:.1%} → {new_bad:.1%}，字母 {old_letters} → {new_letters}，"
                  f"旧词保留 {cov:.0%}{'' if ok else '  不换'}")
            if ok:
                old_s += pg["s"]
                new_s += new_pg["s"]
                wdata["pages"][pi] = new_pg
                changed.append(pi + 1)
        doc.close()
        if not changed:
            continue
        total += len(changed)
        if a.dry_run:
            continue
        wf.write_text(json.dumps(wdata, ensure_ascii=False, separators=(",", ":")), "utf-8")

        notes = []
        for sub, merge in (("trans", lambda v, s: v), ("gloss", keep_gloss)):
            fp = root / sub / f"{pid}.json"
            if fp.exists():
                obj = json.loads(fp.read_text("utf-8"))
                n = inherit(old_s, new_s, obj["sentences"], merge)
                fp.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), "utf-8")
                notes.append(f"{sub} 继承 {n}")

        ep = root / "explain" / f"{pid}.json"
        if ep.exists():
            edata = json.loads(ep.read_text("utf-8"))
            moved, lost = relocate(edata, wdata["pages"], changed)
            ep.write_text(json.dumps(edata, ensure_ascii=False, indent=1) + "\n", "utf-8")
            notes.append(f"解析定位改 {moved}、丢 {lost}")
        print(f"  → {pid} 换了 {changed}；" + "，".join(notes))
    print(f"共换 {total} 页")


if __name__ == "__main__":
    main()
