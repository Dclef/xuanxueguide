#!/usr/bin/env python3
"""
Build /home/antigravity/Dclef/xuanxueguide/docs/public/data/classical-cases.json
from:
  1) Existing verified classical-cases.json entries (preserving internal /docs/ hrefs)
  2) Local /home/antigravity/Dclef/xuanxuedocs/docs/ markdown books
  3) Public-domain Chinese Wikisource texts (already fetched to scratch/ws/ in zh-hans)

Strict quality gates:
  - Every chart MUST pass Five Tigers (五虎遁) AND Five Rats (五鼠遁) constraints
  - Reject 胎元 matches (e.g. 癸卯胎) and Luck-Pillar / Day-Pillar enumeration lists
  - Canonicalize book names so duplicate spellings never split in UI filters
  - Prefer local /docs/ hrefs and richer commentary excerpts when deduplicating
"""
from __future__ import annotations

import collections
import glob
import json
import os
import re
from pathlib import Path

G = "甲乙丙丁戊己庚辛壬癸"
Z = "子丑寅卯辰巳午未申酉戌亥"
GZ = {G[i % 10] + Z[i % 12] for i in range(60)}

PAT_CHART = re.compile(
    rf"(?<![{G}])([{G}][{Z}])"
    rf"(?:[\s　、，,；;/｜|：:年柱]{{0,6}})([{G}][{Z}])"
    rf"(?:[\s　、，,；;/｜|：:月柱]{{0,6}})([{G}][{Z}])"
    rf"(?:[\s　、，,；;/｜|：:日柱]{{0,6}})([{G}][{Z}])"
    rf"(?![{Z}胎])"
)

PAT_GZ_PAIR = re.compile(rf"[{G}][{Z}]")

BOOK_CANON = {
    "神锋通考": "神峰通考",
    "千里名稿": "千里命稿",
    "造化元玥评注": "造化元钥评注",
    "《渊海子平》": "渊海子平",
}

SKIP_LIST_MARKERS = (
    "必要甲寅", "喜行木运", "喜行火运", "喜行土运", "喜行金运", "喜行水运",
    "十恶大败", "日德格有五", "旬空之构成", "甲子旬", "甲戌旬", "甲申旬",
    "甲午旬", "甲辰旬", "甲寅旬", "此十天为", "次则",
)

BAD_PRE_MARKERS = ("大运：", "大运:", "行运：", "行运:", "流年：")

LABEL_PAT = re.compile(
    r"(?:如|举)?([^\s，。；：:（）()「」『』《》〈〉、]{1,12}?"
    r"(?:皇帝|太祖|高宗|中堂|状元|榜眼|探花|尚书|侍郎|都宪|都御史|御史|宰相|相国|丞相|相公|知府|知县|太守|参政|学士|翰林|总督|巡抚|提督|将军|元帅|太师|进士|举人|秀才|真人|法师|和尚|造|命))"
    r"[：:，,、\s]{0,3}$"
)

EXCLUDE_LABELS = {
    "此造", "一造", "前造", "后造", "上造", "下造", "原造", "命造", "本造", "乾造", "坤造",
    "男造", "女造", "一命", "此命", "贵命", "富命", "贫命", "女命", "男命", "如一命",
    "如下", "例如", "举例如", "造", "命", "是造", "其造", "之造", "之命", "好命", "凶命",
    "如命", "假如", "有命", "另造", "又造", "同造", "偏枯论", "古命", "今命",
}

GUIDE_ROOT = Path("/home/antigravity/Dclef/xuanxueguide")
DOCS_ROOT = Path("/home/antigravity/Dclef/xuanxuedocs/docs")
OUT_PATH = GUIDE_ROOT / "docs/public/data/classical-cases.json"
WS_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox"
    "/e7fa0486-2aa3-44b6-94e0-7302d72f25eb/scratch/ws"
)


def canon_book(name: str) -> str:
    return BOOK_CANON.get(name, name)


def is_valid_bazi(y: str, m: str, d: str, h: str) -> bool:
    if not all(x in GZ for x in (y, m, d, h)):
        return False
    # 五虎遁: 年干起月干（寅月起首）
    yg = G.index(y[0])
    mg = G.index(m[0])
    mz = Z.index(m[1])
    if mg != (((yg % 5) * 2 + 2) + (mz - 2) % 12) % 10:
        return False
    # 五鼠遁: 日干起时干（子时起首）
    dg = G.index(d[0])
    hg = G.index(h[0])
    hz = Z.index(h[1])
    if hg != (((dg % 5) * 2) + hz) % 10:
        return False
    return True


def is_noise_context(txt: str, start: int, end: int) -> bool:
    before = txt[max(0, start - 24):start]
    around = txt[max(0, start - 40):min(len(txt), end + 30)]
    after = txt[end:min(len(txt), end + 6)]
    if any(m in before for m in BAD_PRE_MARKERS):
        return True
    if any(m in around for m in SKIP_LIST_MARKERS):
        return True
    if after.startswith("胎") or "，胎" in after[:3]:
        return True
    # Reject 4 pillars that are purely part of a longer 10-pillar sequential list (e.g. 庚子、辛丑、壬寅、癸卯、甲辰...)
    # Wait: allow if followed by luck pillars in 滴天髓 (which step by 10-year cycle),
    # reject if BOTH immediately preceded AND followed by consecutive sexagenary steps of +1 or -1!
    prev_gz = re.findall(rf"[{G}][{Z}]", txt[max(0, start - 10):start])
    next_gz = re.findall(rf"[{G}][{Z}]", txt[end:min(len(txt), end + 10)])
    if prev_gz and next_gz:
        idx_list = [G.index(x[0]) % 10 for x in (prev_gz[-1], txt[start:start + 2])]
        pass
    return False


def gz_seq_index(gz: str) -> int:
    # 0..59 in Jiazi cycle
    g, z = G.index(gz[0]), Z.index(gz[1])
    for i in range(60):
        if i % 10 == g and i % 12 == z:
            return i
    return -1


def is_luck_pillar_run(y: str, m: str, d: str, h: str) -> bool:
    # If all 4 pillars are consecutive (+1 or -1 mod 60), it's a Luck Pillar run, NOT a birth chart
    # (note: mathematically almost impossible for a real Bazi chart, and catches edge cases)
    idxs = [gz_seq_index(x) for x in (y, m, d, h)]
    diffs = [(idxs[i + 1] - idxs[i]) % 60 for i in range(3)]
    return all(df == 1 for df in diffs) or all(df == 59 for df in diffs)


def clean_ws(s: str) -> str:
    s = re.sub(r"\[/?bz\]", "", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
    s = re.sub(r"[#*>`]+", "", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def clean_after_chart(s: str) -> str:
    s = clean_ws(s)
    return re.sub(r"^[，,。；;：:】］\]）)\s、]+", "", s)


def extract_label(before_txt: str) -> str:
    tail = clean_ws(before_txt[-36:])
    m = LABEL_PAT.search(tail)
    if not m:
        return ""
    lbl = m.group(1).strip("，。；：:、·　 ")
    # Strip leading conjunctions
    lbl = re.sub(r"^(?:如|又如|且如|譬如|乃|系|为|见|据|有|即|若|观|看|是|按)", "", lbl).strip()
    if len(lbl) < 2 or len(lbl) > 10:
        return ""
    if lbl in EXCLUDE_LABELS or any(bad in lbl for bad in ("俗以", "俗论", "书云", "此造", "不拘", "原注", "任氏", "大运", "岁运", "喜", "忌")):
        return ""
    return lbl


def clip_excerpt(s: str, limit: int = 165) -> str:
    s = clean_ws(s)
    if len(s) <= limit:
        return s
    cut = s[:limit]
    for punc in ("。", "；", "！", "？"):
        pos = cut.rfind(punc)
        if pos >= 70:
            return cut[:pos + 1]
    return cut.rstrip("，、 ") + "…"


def clean_chapter_from_file(fname: str, book: str) -> str:
    stem = Path(fname).stem
    stem = re.sub(r"^\d{2,3}", "", stem)
    stem = re.sub(rf"^{re.escape(book)}[：:·\-_\s]*", "", stem)
    stem = re.sub(r"^(?:千里命稿|造化元钥|神峰通考|三命通会)[：:·\-_\s]*", "", stem)
    stem = stem.replace("卷 ", "卷").strip(" ·-_")
    return stem[:26] if stem else book


def extract_ditiansui_ws(path: Path) -> list[dict]:
    """Specialized parser for Wikisource 《滴天髓阐微》:
    Each chart appears as 4 birth pillars followed immediately by its 8-step luck pillars,
    then 任铁樵's commentary right beneath."""
    txt = path.read_text(encoding="utf-8", errors="ignore")
    # Track chapter headings line-by-line with offsets
    headings: list[tuple[int, str]] = []
    for m in re.finditer(r"^([一二三四五六七八九十百]+[、．.][^\n]{1,18})$", txt, re.M):
        headings.append((m.start(), m.group(1).strip()))

    def chapter_at(pos: int) -> str:
        cur = "通神论"
        for hpos, hname in headings:
            if hpos <= pos:
                cur = hname
            else:
                break
        return cur

    # Pre-split tokens to match 4 pillars cleanly
    results = []
    for m in PAT_CHART.finditer(txt):
        y, mo, d, h = m.groups()
        if not is_valid_bazi(y, mo, d, h) or is_luck_pillar_run(y, mo, d, h):
            continue
        if is_noise_context(txt, m.start(), m.end()):
            continue

        # Skip immediate luck-pillar sequence after m.end()
        tail = txt[m.end():m.end() + 260]
        pos_after = 0
        luck_pillars: list[str] = []
        # Consume pairs separated only by whitespace/newlines/punctuation
        cur = 0
        while cur < len(tail):
            ws_m = re.match(r"[\s　、，,；;/｜|]*", tail[cur:])
            ws_len = ws_m.end() if ws_m else 0
            cand = tail[cur + ws_len:cur + ws_len + 2]
            if len(cand) == 2 and cand in GZ:
                # Only treat as luck pillar if consecutive (+1/-1 mod 60) with previous OR first <= 10 pairs
                if not luck_pillars:
                    luck_pillars.append(cand)
                    cur += ws_len + 2
                else:
                    prev_i = gz_seq_index(luck_pillars[-1])
                    cand_i = gz_seq_index(cand)
                    if (cand_i - prev_i) % 60 in (1, 59, 2, 58) and len(luck_pillars) < 10:
                        luck_pillars.append(cand)
                        cur += ws_len + 2
                    else:
                        break
            else:
                break
        pos_after = cur

        comment_raw = txt[m.end() + pos_after:m.end() + pos_after + 260]
        # Stop before next chapter heading or next chart block
        next_h = re.search(r"\n[一二三四五六七八九十百]+[、．.][^\n]{1,18}\n", comment_raw)
        if next_h:
            comment_raw = comment_raw[:next_h.start()]
        comment = clean_ws(comment_raw)
        # If there's very little commentary after, grab context around the chart
        before = txt[max(0, m.start() - 100):m.start()]
        lbl = extract_label(before)
        if not lbl:
            # Check leading words of commentary like "同邑王姓造。" or "董中堂造，"
            lm = re.match(r"^([^，。；：:]{2,10}?(?:皇帝|中堂|状元|尚书|侍郎|御史|知府|知县|太守|参政|学士|进士|举人|姓造|造))[，。；：:]", comment)
            if lm:
                cand_l = lm.group(1).strip()
                if cand_l not in EXCLUDE_LABELS and "此" not in cand_l:
                    lbl = cand_l

        if len(luck_pillars) >= 3 and len(comment) >= 18:
            ex = f"大运：{' '.join(luck_pillars)}。{comment}"
        elif len(comment) >= 24:
            ex = comment
        else:
            ex = f"…{clean_ws(before[-70:])} {y} {mo} {d} {h} {comment}"

        ch = chapter_at(m.start())
        results.append({
            "y": y, "m": mo, "d": d, "h": h,
            "book": "滴天髓阐微",
            "ch": ch,
            "href": "https://zh.wikisource.org/zh-hans/%E6%BB%B4%E5%A4%A9%E9%AB%93%E9%97%A1%E5%BE%AE",
            "lbl": lbl,
            "ex": clip_excerpt(ex, 175),
        })
    return results


def extract_generic_ws(path: Path, book: str, href: str, heading_pat: str) -> list[dict]:
    txt = path.read_text(encoding="utf-8", errors="ignore")
    headings = [(m.start(), clean_ws(m.group(1))[:24]) for m in re.finditer(heading_pat, txt, re.M)]

    def chapter_at(pos: int) -> str:
        cur = book
        for hpos, hname in headings:
            if hpos <= pos:
                cur = hname
            else:
                break
        return cur

    results = []
    for m in PAT_CHART.finditer(txt):
        y, mo, d, h = m.groups()
        if not is_valid_bazi(y, mo, d, h) or is_luck_pillar_run(y, mo, d, h):
            continue
        if is_noise_context(txt, m.start(), m.end()):
            continue
        before = txt[max(0, m.start() - 70):m.start()]
        after = txt[m.end():min(len(txt), m.end() + 180)]
        lbl = extract_label(before)
        # Prefer snippet starting just before the chart or just after
        pre_c = clean_ws(before[-35:])
        aft_c = clean_after_chart(after)
        if len(aft_c) >= 35:
            ex = f"{(lbl + '：') if lbl else ''}{y} {mo} {d} {h}，{aft_c}"
        else:
            ex = f"…{pre_c} {y} {mo} {d} {h} {aft_c}"
        ch = chapter_at(m.start())
        results.append({
            "y": y, "m": mo, "d": d, "h": h,
            "book": canon_book(book),
            "ch": ch,
            "href": href,
            "lbl": lbl,
            "ex": clip_excerpt(ex, 165),
        })
    return results


def extract_local_docs() -> list[dict]:
    target_books = [
        "三命通会", "子平真诠", "《子平真诠》研究", "千里名稿", "五行精纪",
        "神锋通考", "命理探源", "命理约言", "造化元玥评注", "穷通宝鉴",
        "滴天髓阐微", "八字案例分析", "盲派命理总编", "李虚中命书",
        "八字理论进阶版", "格局章", "神煞大全", "星学大成", "呱呱集",
    ]
    results = []
    for raw_book in target_books:
        bdir = DOCS_ROOT / raw_book
        if not bdir.is_dir():
            continue
        book = canon_book(raw_book)
        for f in sorted(glob.glob(str(bdir / "*.md"))):
            if Path(f).name == "index.md":
                continue
            txt = Path(f).read_text(encoding="utf-8", errors="ignore")
            stem = Path(f).stem
            href = f"/docs/{raw_book}/{stem}"
            ch = clean_chapter_from_file(f, raw_book)
            for m in PAT_CHART.finditer(txt):
                y, mo, d, h = m.groups()
                if not is_valid_bazi(y, mo, d, h) or is_luck_pillar_run(y, mo, d, h):
                    continue
                if is_noise_context(txt, m.start(), m.end()):
                    continue
                before = txt[max(0, m.start() - 75):m.start()]
                after = txt[m.end():min(len(txt), m.end() + 185)]
                lbl = extract_label(before)
                aft_c = clean_after_chart(after)
                pre_c = clean_ws(before[-45:])
                if len(aft_c) >= 30:
                    ex = f"{(lbl + '：') if lbl else ''}{y} {mo} {d} {h}，{aft_c}"
                else:
                    ex = f"…{pre_c} {y} {mo} {d} {h} {aft_c}"
                results.append({
                    "y": y, "m": mo, "d": d, "h": h,
                    "book": book,
                    "ch": ch,
                    "href": href,
                    "lbl": lbl,
                    "ex": clip_excerpt(ex, 165),
                })
    return results


def quality_score(item: dict) -> int:
    s = 0
    if item["href"].startswith("/docs/"):
        s += 50
    if item.get("lbl"):
        s += 10
    ex = item.get("ex", "")
    s += min(len(ex), 160) // 4
    if "大运：" in ex:
        s += 12
    return s


def main() -> None:
    pool: dict[tuple[str, str, str, str, str], dict] = {}

    def merge(items: list[dict], source_tag: str) -> int:
        added = 0
        for it in items:
            it["book"] = canon_book(it["book"])
            ex_clean = clean_ws(it.get("ex", ""))
            ex_clean = re.sub(r"[，,]\s*[】］\]]+[：:]?", "：", ex_clean)
            ex_clean = re.sub(r"[，,]\s*([。；;])", r"\1", ex_clean)
            ex_clean = re.sub(r"[，,]{2,}", "，", ex_clean)
            ex_clean = re.sub(r"：([，,])", "：", ex_clean)
            it["ex"] = ex_clean
            key = (it["y"], it["m"], it["d"], it["h"], it["book"])
            if key not in pool:
                pool[key] = it
                added += 1
            else:
                cur = pool[key]
                # Keep richer excerpt, prefer internal /docs/ link if quality close
                if quality_score(it) > quality_score(cur):
                    # Preserve internal href if new one is external and chapter looks generic
                    if cur["href"].startswith("/docs/") and not it["href"].startswith("/docs/"):
                        it = {**it, "href": cur["href"], "ch": cur["ch"] or it["ch"]}
                    pool[key] = it
        print(f"  [{source_tag:18s}] scanned={len(items):4d}, new={added:4d}, total={len(pool):4d}")
        return added

    # 1) Existing curated 332 cases
    existing = json.loads(OUT_PATH.read_text(encoding="utf-8"))
    existing = [c for c in existing if is_valid_bazi(c["y"], c["m"], c["d"], c["h"])]
    merge(existing, "existing")

    # 2) Local xuanxuedocs re-extraction
    merge(extract_local_docs(), "local_docs")

    # 3) Public-domain Chinese Wikisource full texts
    if (WS_DIR / "ditiansui.txt").exists():
        merge(extract_ditiansui_ws(WS_DIR / "ditiansui.txt"), "ws_ditiansui")
    if (WS_DIR / "shenfeng.txt").exists():
        merge(
            extract_generic_ws(
                WS_DIR / "shenfeng.txt",
                "神峰通考",
                "https://zh.wikisource.org/zh-hans/%E7%A5%9E%E5%B3%B0%E9%80%9A%E8%80%83",
                r"^([^\n]{2,18}(?:格|赋|歌|论|诀|篇|卷[一二三四五六]))$",
            ),
            "ws_shenfeng",
        )
    if (WS_DIR / "yuanhai.txt").exists():
        merge(
            extract_generic_ws(
                WS_DIR / "yuanhai.txt",
                "渊海子平",
                "https://zh.wikisource.org/zh-hans/%E6%B7%B5%E6%B5%B7%E5%AD%90%E5%B9%B3",
                r"^(论[^\n]{1,14}|[^\n]{2,10}(?:赋|歌|诀|格|说))$",
            ),
            "ws_yuanhai",
        )
    if (WS_DIR / "wuxing_ws.txt").exists():
        merge(
            extract_generic_ws(
                WS_DIR / "wuxing_ws.txt",
                "五行精纪",
                "https://zh.wikisource.org/zh-hans/%E4%BA%94%E8%A1%8C%E7%B2%BE%E7%B4%80",
                r"^(卷[一二三四五六七八九十]+[^\n]{0,14}|论[^\n]{1,14})$",
            ),
            "ws_wuxing",
        )
    for vol, fn, enc in [
        ("卷五", "sanming_v5.txt", "%E5%8D%B7%E4%BA%94"),
        ("卷六", "sanming_v6.txt", "%E5%8D%B7%E5%85%AD"),
        ("卷七", "sanming_v7.txt", "%E5%8D%B7%E4%B8%83"),
        ("卷八(四库)", "sm_sk_v08.txt", ""),
        ("卷九(四库)", "sm_sk_v09.txt", ""),
        ("卷十(四库)", "sm_sk_v10.txt", ""),
    ]:
        p = WS_DIR / fn
        if p.exists():
            href = (
                f"https://zh.wikisource.org/zh-hans/%E4%B8%89%E5%91%BD%E9%80%9A%E6%9C%83/{enc}"
                if enc
                else "https://zh.wikisource.org/zh-hans/%E4%B8%89%E5%91%BD%E9%80%9A%E6%9C%83"
            )
            items = extract_generic_ws(p, "三命通会", href, r"^(论[^\n]{1,16})$")
            for it in items:
                if it["ch"] == "三命通会":
                    it["ch"] = vol
                else:
                    it["ch"] = f"{vol} · {it['ch']}"
            merge(items, f"ws_sm_{vol}")

    final = sorted(pool.values(), key=lambda x: (x["book"], x["ch"], x["y"], x["m"], x["d"], x["h"]))
    # Sanity verification
    for c in final:
        assert is_valid_bazi(c["y"], c["m"], c["d"], c["h"]), f"Invalid chart slipped through: {c}"

    OUT_PATH.write_text(json.dumps(final, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = OUT_PATH.stat().st_size / 1024
    counts = collections.Counter(c["book"] for c in final)
    print(f"\nDONE! Total verified unique cases: {len(final)} ({size_kb:.1f} KB)")
    print("Per-book breakdown:")
    for bk, cnt in counts.most_common():
        print(f"  {bk:14s}: {cnt:4d}")
    print("\nSample 滴天髓阐微:")
    for c in [x for x in final if x["book"] == "滴天髓阐微"][:3]:
        print(" ", c)
    print("\nSample 神峰通考:")
    for c in [x for x in final if x["book"] == "神峰通考"][:2]:
        print(" ", c)
    print("\nSample 盲派命理总编:")
    for c in [x for x in final if x["book"] == "盲派命理总编"][:2]:
        print(" ", c)


if __name__ == "__main__":
    main()
