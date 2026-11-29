#!/usr/bin/env python3
"""生成游戏使用的最终数据：geo.js / scores.js / calendar.js"""
import json, os, csv, re, math, random

BASE = os.path.expanduser("~/workspace")
GEO = os.path.join(BASE, "data/geo")
OUT = os.path.join(BASE, "data")
XLSX = os.path.join(BASE, "data/全国高考本科批次分数线_2001-2026.xlsx")

PROV_MAP = {
    "北京": "北京市", "天津": "天津市", "河北": "河北省", "山西": "山西省",
    "内蒙古": "内蒙古自治区", "辽宁": "辽宁省", "吉林": "吉林省", "黑龙江": "黑龙江省",
    "上海": "上海市", "江苏": "江苏省", "浙江": "浙江省", "安徽": "安徽省",
    "福建": "福建省", "江西": "江西省", "山东": "山东省", "河南": "河南省",
    "湖北": "湖北省", "湖南": "湖南省", "广东": "广东省", "广西": "广西壮族自治区",
    "海南": "海南省", "重庆": "重庆市", "四川": "四川省", "贵州": "贵州省",
    "云南": "云南省", "西藏": "西藏自治区", "陕西": "陕西省", "甘肃": "甘肃省",
    "青海": "青海省", "宁夏": "宁夏回族自治区", "新疆": "新疆维吾尔自治区",
}

def max_score(prov, year):
    if prov == "上海市":
        return 600 if year <= 2016 else 660
    if prov == "浙江省":
        return 810 if year <= 2016 else 750
    if prov == "江苏省":
        return 480 if year <= 2020 else 750
    if prov == "海南省":
        return 900
    return 750

def build_geo():
    prov = json.load(open(os.path.join(GEO, "province.json")))["features"]
    city = json.load(open(os.path.join(GEO, "city.json")))["features"]
    cnt = json.load(open(os.path.join(GEO, "county.json")))["features"]

    direct = {"北京市", "天津市", "上海市", "重庆市"}
    pcity = {}
    for c in city:
        if c["n"] == "不统计":
            p = c.get("prov")
            if p in direct:
                continue
            c["n"] = p + "直辖" if p in ("海南省", "新疆维吾尔自治区") else p
            c["code"] = c.get("provcode")
        pcity[c["code"]] = c

    for c in cnt:
        if not c.get("city") or c["city"] == "不统计":
            p = c.get("prov")
            if p in direct:
                c["city"] = p
                c["citycode"] = c.get("provcode")
            elif p == "海南省":
                c["city"], c["citycode"] = "海南省直辖", "460000"
            elif p == "新疆维吾尔自治区":
                c["city"], c["citycode"] = "新疆维吾尔自治区直辖", "650000"
            else:
                c["city"], c["citycode"] = p, c.get("provcode")
    # 去除直辖市下"不统计"导致的重名
    for c in cnt:
        if c["n"] == "不统计":
            c["n"] = c["city"]

    data = {"provinces": prov, "cities": city, "counties": cnt}
    with open(os.path.join(OUT, "geo.js"), "w", encoding="utf-8") as f:
        f.write("window.GEO=")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print("geo.js", round(os.path.getsize(os.path.join(OUT, "geo.js")) / 1e6, 2), "MB")

def parse_scores():
    import openpyxl
    wb = openpyxl.load_workbook(XLSX, data_only=True)
    raw = {}
    for sheet in wb.sheetnames:
        if sheet == "说明":
            continue
        prov = PROV_MAP.get(sheet)
        if not prov:
            continue
        rows = list(wb[sheet].iter_rows(values_only=True))[1:]
        rec = {}
        for r in rows:
            if not r or not isinstance(r[0], int):
                continue
            y, kind, l1, l2, l3 = r[0], (r[1] or ""), r[2], r[3], r[4]
            if l1 is None and l2 is None and l3 is None:
                continue
            if isinstance(l1, (int, float)):
                top = float(l1)
                bach = float(l2) if isinstance(l2, (int, float)) else top * 0.87
            elif isinstance(l2, (int, float)):
                top = float(l2)
                bach = float(l3) if isinstance(l3, (int, float)) else top * 0.85
            else:
                top = float(l3)
                bach = top * 0.8
            if bach > top:
                bach, top = top, bach
            scale = 750.0 / max_score(prov, y)
            rec.setdefault(y, {})[kind_key(kind)] = [round(top * scale), round(bach * scale)]
        raw[prov] = rec
    return raw

def kind_key(kind):
    if kind in ("文科", "历史类", "首选历史"):
        return "h"
    if kind in ("理科", "物理类", "首选物理"):
        return "p"
    return "b"

def interp(series):
    """对 [year]->value 缺失做线性插值。series: dict year->float"""
    ys = sorted(series)
    out = dict(series)
    for i in range(1, len(ys)):
        a, b = ys[i - 1], ys[i]
        if b - a > 1:
            va, vb = series[a], series[b]
            for y in range(a + 1, b):
                out[y] = va + (vb - va) * (y - a) / (b - a)
    return out

def deterministic_noise(prov, year, salt, amp, rng_seed):
    r = random.Random(f"{prov}-{year}-{salt}-{rng_seed}")
    return r.uniform(-amp, amp)

def build_scores():
    raw = parse_scores()
    provs = list(PROV_MAP.values())
    years = list(range(2001, 2051))
    result = {}
    for prov in provs:
        rec = raw.get(prov, {})
        hs_top, hs_bach, ps_top, ps_bach = {}, {}, {}, {}
        for y in range(2015, 2027):
            d = rec.get(y, {})
            if "b" in d:
                hs_top[y], hs_bach[y] = d["b"]
                ps_top[y], ps_bach[y] = d["b"]
            if "h" in d:
                hs_top[y], hs_bach[y] = d["h"]
            if "p" in d:
                ps_top[y], ps_bach[y] = d["p"]
        if not hs_top:
            hs_top, hs_bach = dict(ps_top), dict(ps_bach)
        if not ps_top:
            ps_top, ps_bach = dict(hs_top), dict(hs_bach)
        if not hs_bach:
            hs_bach = {y: t * 0.86 for y, t in hs_top.items()}
        if not ps_bach:
            ps_bach = {y: t * 0.86 for y, t in ps_top.items()}

        hs_top, ps_top = interp(hs_top), interp(ps_top)
        hs_bach, ps_bach = interp(hs_bach), interp(ps_bach)

        def extrapolate(series, back_amp):
            """用 2021-2026 趋势外推 2027+，用 2015 锚回推 2001-2014。"""
            known = {y: v for y, v in series.items() if 2015 <= y <= 2026}
            ys = sorted(known)
            if not ys:
                return {}
            out = {}
            base = known.get(2015, known[ys[0]])
            for y in range(2001, 2015):
                off = (2015 - y) * (1.6 + 0.5 * back_amp)
                out[y] = base + off + deterministic_noise(prov, y, "old", 9 * back_amp, 11)
            recent = [(y, known[y]) for y in ys if y >= 2021]
            if len(recent) >= 2:
                n = len(recent)
                mx = sum(y for y, _ in recent) / n
                my = sum(v for _, v in recent) / n
                num = sum((y - mx) * (v - my) for y, v in recent)
                den = sum((y - mx) ** 2 for y, _ in recent)
                slope = num / den if den else 0
                slope = max(-1.3, min(1.3, slope))
            else:
                slope = 0
            last = known.get(2026, known[ys[-1]])
            for y in range(2027, 2051):
                out[y] = last + slope * (y - 2026) + deterministic_noise(prov, y, "future", 6.5, 23)
            return out

        htop = dict(hs_top); htop.update(extrapolate(hs_top, 1.0))
        ptop = dict(ps_top); ptop.update(extrapolate(ps_top, 1.0))
        hbach = dict(hs_bach); hbach.update(extrapolate(hs_bach, 0.9))
        pbach = dict(ps_bach); pbach.update(extrapolate(ps_bach, 0.9))

        def clamp(v, lo, hi):
            return max(lo, min(hi, v))

        H, P = [], []
        for y in years:
            t = clamp(round(htop[y]), 380, 700)
            b = clamp(round(hbach[y]), 260, t - 15)
            H.append([t, b])
            t2 = clamp(round(ptop[y]), 360, 700)
            b2 = clamp(round(pbach[y]), 240, t2 - 15)
            P.append([t2, b2])
        result[prov] = {"h": H, "p": P}
    payload = {"startYear": 2001, "years": years, "data": result}
    with open(os.path.join(OUT, "scores.js"), "w", encoding="utf-8") as f:
        f.write("window.SCORE_DATA=")
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print("scores.js", round(os.path.getsize(os.path.join(OUT, "scores.js")) / 1024, 1), "KB")
    return payload

def cn_date(s):
    m = re.match(r"(\d+)月(\d+)日", s.strip())
    if m:
        return [int(m.group(1)), int(m.group(2))]
    return None

def build_calendar(payload):
    # 年节日
    year_fest = []
    with open(os.path.join(BASE, "data/年节日.csv"), encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            d = cn_date(row["日期"])
            if not d:
                continue
            year_fest.append({"m": d[0], "d": d[1], "n": row["名称"], "c": row["典型活动与内容"]})
    # 农历节日
    lunar = []
    with open(os.path.join(BASE, "data/农历节日.csv"), encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            y = int(row["公历年"])
            lunar.append({
                "y": y,
                "chunjie": row["春节(正月初一)"], "yuanxiao": row["元宵(正月十五)"],
                "duanwu": row["端午(五月初五)"], "qixi": row["七夕(七月初七)"],
                "zhongqiu": row["中秋(八月十五)"], "chongyang": row["重阳(九月初九)"],
                "chuxi": row["除夕(上年腊月末)"], "laba": row["腊八(上年腊月初八)"],
            })
    # 重大事件
    events = []
    with open(os.path.join(BASE, "data/重大事件.csv"), encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            events.append({
                "y": int(row["年份"]), "d": row["日期"], "t": row["事件"], "c": row["内容要点"],
            })
    out = {"yearFestivals": year_fest, "lunar": lunar, "majorEvents": events}
    with open(os.path.join(OUT, "calendar.js"), "w", encoding="utf-8") as f:
        f.write("window.CAL_DATA=")
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print("calendar.js", round(os.path.getsize(os.path.join(OUT, "calendar.js")) / 1024, 1), "KB",
          "fest", len(year_fest), "lunar", len(lunar), "events", len(events))

if __name__ == "__main__":
    build_geo()
    payload = build_scores()
    build_calendar(payload)
    for p in ["北京市", "河南省", "江苏省", "海南省", "西藏自治区", "新疆维吾尔自治区"]:
        d = payload["data"][p]
        print(p, "2001", d["h"][0], "2015", d["h"][14], "2024", d["h"][23], "2030", d["h"][29], "2050", d["h"][49])
