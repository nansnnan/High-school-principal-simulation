#!/usr/bin/env python3
"""把省/市/县 shp 转成游戏使用的紧凑 GeoJSON(JS) 数据。"""
import json, math, os, sys, time
import shapefile
import dbfread

SRC = os.path.expanduser("~/workspace/data")
OUT = os.path.expanduser("~/workspace/data/geo")

def dp_open(pts, tol):
    """开链 Douglas-Peucker。"""
    n = len(pts)
    if n < 3:
        return pts[:]
    keep = [False] * n
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        s, e = stack.pop()
        if e - s < 2:
            continue
        ax, ay = pts[s]
        bx, by = pts[e]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy) or 1e-12
        best, bi = -1.0, -1
        for i in range(s + 1, e):
            px, py = pts[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack.append((s, bi))
            stack.append((bi, e))
    return [p for p, k in zip(pts, keep) if k]


def dp(pts, tol):
    """闭合/开链通用简化。闭合环先按最远点切成两段再处理。"""
    if len(pts) < 4:
        return pts
    closed = pts[0][0] == pts[-1][0] and pts[0][1] == pts[-1][1]
    if not closed:
        return dp_open(pts, tol)
    body = pts[:-1]
    if len(body) < 3:
        return pts
    far, fd = 0, -1.0
    for i in range(1, len(body)):
        d = (body[i][0] - body[0][0]) ** 2 + (body[i][1] - body[0][1]) ** 2
        if d > fd:
            fd, far = d, i
    a = dp_open(body[: far + 1], tol)
    b = dp_open(body[far:], tol)
    merged = a[:-1] + b
    if merged and merged[0] != merged[-1]:
        merged.append(merged[0])
    return merged


def ring_area(r):
    a = 0.0
    n = len(r)
    for i in range(n):
        x1, y1 = r[i]
        x2, y2 = r[(i + 1) % n]
        a += x1 * y2 - x2 * y1
    return a / 2.0

def centroid(rings):
    # 面积加权质心，用外环
    best = None
    for r in rings:
        a = abs(ring_area(r))
        if len(r) < 4:
            continue
        if best is None or a > best[0]:
            best = (a, r)
    if not best:
        return [0, 0]
    r = best[1]
    a = ring_area(r)
    cx = cy = 0.0
    n = len(r)
    for i in range(n):
        x1, y1 = r[i]
        x2, y2 = r[(i + 1) % n]
        f = x1 * y2 - x2 * y1
        cx += (x1 + x2) * f
        cy += (y1 + y2) * f
    if abs(a) < 1e-12:
        return [round(r[0][0], 3), round(r[0][1], 3)]
    return [round(cx / (6 * a), 3), round(cy / (6 * a), 3)]

def shape_rings(shp, min_area):
    """提取所有外环/内环，返回 (rings, bbox)。"""
    rings = []
    xs, ys = [], []
    try:
        gi = shp.__geo_interface__
        g = gi["geometry"] if "geometry" in gi else gi
    except Exception:
        return [], None
    t = g.get("type")
    polys = []
    if t == "Polygon":
        polys = [g["coordinates"]]
    elif t == "MultiPolygon":
        polys = g["coordinates"]
    for poly in polys:
        for ring in poly:
            pts = [(round(p[0], 4), round(p[1], 4)) for p in ring]
            if len(pts) < 4:
                continue
            rings.append(pts)
            for p in pts:
                xs.append(p[0]); ys.append(p[1])
    bbox = [min(xs), min(ys), max(xs), max(ys)] if xs else None
    return rings, bbox

def build(level, shpf, dbff, tol, min_area, name_fields, extra_fields):
    sf = shapefile.Reader(os.path.join(SRC, shpf), encoding="utf-8")
    recs = list(dbfread.DBF(os.path.join(SRC, dbff), encoding="utf-8"))
    out = []
    for i, sr in enumerate(sf.shapeRecords()):
        rec = recs[i]
        rings, bbox = shape_rings(sr.shape, min_area)
        if not rings:
            continue
        big = max(abs(ring_area(r)) for r in rings)
        floor = max(big * 0.002, 1e-5)
        rings = [r for r in rings if abs(ring_area(r)) >= floor]
        # 简化
        simple = []
        for r in rings:
            s = dp(r, tol)
            if len(s) < 4:
                s = r[:4]
            simple.append([round(v, 3) for p in s for v in p])
        feat = {
            "n": rec[extra_fields.get("name", name_fields[0])] or "?",
            "c": centroid([[tuple(x) for x in zip(flat[0::2], flat[1::2])] for flat in simple]),
            "b": [round(v, 2) for v in bbox],
            "g": simple,
        }
        for k, f in extra_fields.items():
            if k == "name":
                continue
            feat[k] = rec.get(f)
        out.append(feat)
    return out

def main():
    os.makedirs(OUT, exist_ok=True)
    t0 = time.time()
    specs = [
        ("province", "2024年初省级.shp", "2024年初省级.dbf", 0.02, 0.02,
         ["省"], {"name": "省", "code": "省级码", "type": "省类型"}),
        ("city", "2024年初地级.shp", "2024年初地级.dbf", 0.012, 0.02,
         ["地级"], {"name": "地级", "code": "地级码", "prov": "省级", "provcode": "省级码", "type": "地级类"}),
        ("county", "2024年初县级.shp", "2024年初县级.dbf", 0.008, 0.015,
         ["县级"], {"name": "县级", "code": "县级码", "city": "地级", "citycode": "地级码",
                   "prov": "省级", "provcode": "省级码", "type": "县级类"}),
    ]
    for lvl, shp, dbf, tol, ma, nf, ef in specs:
        data = build(lvl, shp, dbf, tol, ma, nf, ef)
        path = os.path.join(OUT, lvl + ".json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"level": lvl, "features": data}, f, ensure_ascii=False, separators=(",", ":"))
        print(lvl, len(data), os.path.getsize(path) / 1e6, "MB", round(time.time() - t0, 1), "s")

if __name__ == "__main__":
    main()
