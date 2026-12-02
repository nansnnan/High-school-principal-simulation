#!/usr/bin/env python3
"""用纯代码渲染宣传视频（PIL 逐帧 + ffmpeg 编码）。"""
import os, math, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1280, 720, 30
OUT = os.path.expanduser("~/workspace/docs/promo.mp4")
DUR = 44  # 秒

BG1 = (247, 238, 218)
BG2 = (232, 214, 178)
BROWN = (107, 74, 34)
TEXT = (63, 52, 39)
MUTED = (139, 122, 94)
ACCENT = (176, 122, 58)
GOLD = (168, 103, 26)
GREEN = (79, 125, 74)
RED = (179, 69, 47)
CARD = (253, 248, 236)


def find_font():
    cands = [
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 0),
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", 0),
        ("/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc", 0),
        ("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", 0),
        ("/usr/share/fonts/truetype/wqy/wqy-microhei.ttc", 0),
    ]
    for p, idx in cands:
        if os.path.exists(p):
            return p, idx
    return None, 0


FONT_PATH, FONT_IDX = find_font()
_cache = {}


def font(size, bold=True):
    key = (size, bold)
    if key in _cache:
        return _cache[key]
    f = None
    if FONT_PATH:
        try:
            f = ImageFont.truetype(FONT_PATH, size, index=FONT_IDX)
        except Exception:
            f = None
    if f is None:
        f = ImageFont.load_default()
    _cache[key] = f
    return f


def gradient(w, h, c1, c2):
    img = Image.new("RGB", (w, h), c1)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        col = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=col)
    return img


BASE = gradient(W, H, BG1, BG2).convert("RGBA")


def new_frame():
    frame = BASE.copy()
    d = ImageDraw.Draw(frame)
    return frame, d


def text(d, xy, s, size, color, alpha=255, anchor="la", bold=True):
    f = font(size, bold)
    d.text(xy, s, font=f, fill=color + (alpha,), anchor=anchor)


def ease(t):
    return 1 - (1 - t) ** 3


def fade(t, start, dur):
    if t < start:
        return 0
    if t >= start + dur:
        return 1
    return (t - start) / dur


def scene_title(t):
    frame, d = new_frame()
    # 装饰圆
    d.ellipse([W * 0.72, -H * 0.2, W * 1.25, H * 0.7], fill=ACCENT + (26,))
    d.ellipse([-W * 0.18, H * 0.55, W * 0.4, H * 1.25], fill=GREEN + (22,))
    a = fade(t, 0.2, 0.8)
    ty = 250 - 30 * ease(a)
    text(d, (W / 2, ty), "高中校长模拟器", 84, BROWN, int(a * 255), "ma")
    a2 = fade(t, 0.9, 0.8)
    text(d, (W / 2, 372), "从 2000 到 2050，经营一所高中五十年", 30, MUTED, int(a2 * 255), "ma")
    a3 = fade(t, 1.6, 0.8)
    text(d, (W / 2, 452), "选址 · 招生 · 培养 · 高考 · 声誉", 22, ACCENT, int(a3 * 255), "ma")
    # 底部进度
    a4 = fade(t, 2.2, 0.6)
    d.line([W * 0.36, 520, W * 0.64, 520], fill=GOLD + (int(a4 * 120),), width=2)
    text(d, (W / 2, 560), "v1.0.39", 18, MUTED, int(a4 * 255), "ma")
    return frame


def scene_location(t):
    frame, d = new_frame()
    text(d, (W / 2, 90), "第一步 · 选择立校地点", 46, BROWN, 230, "ma")
    # 地图点阵与路径
    pts = [(260, 330), (470, 260), (700, 320), (930, 250), (1020, 390)]
    prog = min(1, t / 1.4)
    d.line([pts[0], pts[1]], fill=ACCENT + (int(prog * 160),), width=3)
    for i, (x, y) in enumerate(pts):
        ap = fade(t, 0.2 + i * 0.18, 0.4)
        if ap <= 0:
            continue
        r = 10 + 4 * ap
        d.ellipse([x - r * 2.2, y - r * 2.2, x + r * 2.2, y + r * 2.2], fill=ACCENT + (int(ap * 40),))
        d.ellipse([x - r, y - r, x + r, y + r], fill=GOLD + (int(ap * 220),))
    # 地名
    names = ["河南省", "安阳市", "安阳县"]
    for i, nm in enumerate(names):
        ap = fade(t, 0.8 + i * 0.45, 0.4)
        text(d, (W / 2, 440 + i * 46), nm, 34 if i == 2 else 26,
             TEXT if i == 2 else MUTED, int(ap * 255), "ma")
    a = fade(t, 2.4, 0.6)
    text(d, (W / 2, 620), "「安阳第一中学」由此诞生", 26, ACCENT, int(a * 255), "ma")
    return frame


def scene_campus(t):
    frame, d = new_frame()
    text(d, (W / 2, 84), "第二步 · 建设校园", 46, BROWN, 230, "ma")
    # 地基
    base_y = 560
    prog = min(1, t / 1.6)
    # 教学楼
    for i, (x, w, h, color, label) in enumerate([
        (150, 220, 200, (216, 196, 152), "教学楼"),
        (420, 160, 150, (200, 212, 176), "实验楼"),
        (620, 180, 160, (203, 207, 216), "图书馆"),
        (840, 160, 120, (226, 201, 164), "食堂"),
        (1030, 120, 180, (208, 194, 160), "宿舍"),
    ]):
        ap = fade(t, 0.3 + i * 0.22, 0.5)
        if ap <= 0:
            continue
        bh = h * ease(ap)
        y = base_y - bh
        d.rectangle([x, y, x + w, base_y], fill=color + (255,), outline=(154, 123, 79, 255), width=2)
        # 屋顶
        d.polygon([(x - 8, y), (x + w / 2, y - 26), (x + w + 8, y)], fill=(143, 107, 63, 255))
        # 窗
        for r in range(3):
            for c in range(max(2, w // 60)):
                wx = x + 14 + c * (w - 24) / max(1, (w // 60))
                wy = y + 16 + r * (bh - 40) / 3
                if wy + 12 < base_y - 8:
                    d.rectangle([wx, wy, wx + 14, wy + 14], fill=(188, 211, 224, 255))
        text(d, (x + w / 2, base_y + 14), label, 18, TEXT, int(ap * 255), "ma")
    # 操场跑道
    ap = fade(t, 1.6, 0.8)
    if ap > 0:
        import math
        d.ellipse([W * 0.33, H * 0.235, W * 0.67, H * 0.4], outline=(201, 109, 74, int(ap * 230)), width=8)
        d.ellipse([W * 0.36, H * 0.255, W * 0.64, H * 0.38], fill=(95, 155, 82, int(ap * 180)))
    # 学生点
    ap = fade(t, 2.4, 0.8)
    if ap > 0:
        for i in range(40):
            rnd = random.Random(i)
            x = 120 + rnd.random() * (W - 240)
            y = base_y + 20 + rnd.random() * (H - base_y - 40)
            d.ellipse([x, y, x + 5, y + 5], fill=RED + (int(ap * 170),))
    return frame


def scene_gaokao(t):
    frame, d = new_frame()
    text(d, (W / 2, 84), "第三步 · 培养学生", 46, BROWN, 230, "ma")
    # 折线图
    ox, oy, gw, gh = 220, 540, 720, 320
    d.line([ox, oy, ox, oy - gh], fill=BROWN + (120,), width=2)
    d.line([ox, oy, ox + gw, oy], fill=BROWN + (120,), width=2)
    prog = min(1, t / 2.2)
    pts = []
    for i in range(13):
        x = ox + gw * i / 12
        v = oy - gh * (0.12 + 0.78 * (i / 12) ** 1.4)
        pts.append((x, v))
    n = max(1, int(prog * 12))
    for i in range(n):
        d.line([pts[i], pts[i + 1]], fill=ACCENT + (255,), width=5)
        d.ellipse([pts[i][0] - 6, pts[i][1] - 6, pts[i][0] + 6, pts[i][1] + 6], fill=GOLD + (255,))
    # 数字
    a = fade(t, 1.2, 0.8)
    rate = int(0 + 0.45 * ease(prog) * 100)
    text(d, (1040, 225), f"{rate}%", 72, ACCENT, int(a * 255), "ma")
    text(d, (1040, 330), "一本率", 24, MUTED, int(a * 255), "ma")
    text(d, (1040, 400), "985 / 一本 / 本科", 20, TEXT, int(a * 160), "ma")
    text(d, (1040, 440), "逐年攀升", 20, GOLD, int(a * 160), "ma")
    a2 = fade(t, 2.6, 0.6)
    text(d, (W / 2, 640), "从首届 0 人，到桃李满门", 26, MUTED, int(a2 * 255), "ma")
    return frame


def scene_daily(t):
    frame, d = new_frame()
    text(d, (W / 2, 84), "第四步 · 经营日常", 46, BROWN, 230, "ma")
    # 天气卡
    cards = [
        (160, 210, "晴", "24°C", (201, 160, 60)),
        (400, 210, "雪", "-6°C", (110, 130, 160)),
        (640, 210, "雨", "18°C", (90, 120, 150)),
        (880, 210, "雾", "12°C", (140, 150, 140)),
    ]
    for i, (x, y, nm, temp, col) in enumerate(cards):
        ap = fade(t, 0.2 + i * 0.15, 0.5)
        if ap <= 0:
            continue
        d.rounded_rectangle([x, y, x + 190, y + 150], radius=16, fill=CARD + (int(ap * 255),), outline=(221, 201, 163, int(ap * 255)), width=2)
        text(d, (x + 95, y + 52), nm, 40, col, int(ap * 255), "ma")
        text(d, (x + 95, y + 108), temp, 26, TEXT, int(ap * 255), "ma")
    # 音符
    a = fade(t, 1.2, 0.6)
    if a > 0:
        for i in range(5):
            x = W * 0.2 + i * 90
            y = 480 - 40 * math.sin(t * 2 + i)
            d.ellipse([x, y, x + 26, y + 22], fill=ACCENT + (int(a * 200),))
            d.line([x + 24, y + 4, x + 24, y - 26], fill=ACCENT + (int(a * 200),), width=4)
    a2 = fade(t, 2.2, 0.6)
    text(d, (W / 2, 560), "运动会 · 艺术节 · 广播点歌", 26, TEXT, int(a2 * 255), "ma")
    text(d, (W / 2, 610), "天气与昼夜，也牵动学生的心情", 22, MUTED, int(a2 * 200), "ma")
    return frame


def scene_rank(t):
    frame, d = new_frame()
    text(d, (W / 2, 84), "第五步 · 走向全国", 46, BROWN, 230, "ma")
    rows = [("市第一中学", 0.78), ("实验高级中学", 0.63), ("安阳第一中学", 0.52), ("平阳中学", 0.41), ("第三中学", 0.30)]
    for i, (nm, rate) in enumerate(rows):
        ap = fade(t, 0.3 + i * 0.2, 0.5)
        if ap <= 0:
            continue
        y = 190 + i * 84
        d.rounded_rectangle([240, y, 1040, y + 62], radius=12, fill=CARD + (int(ap * 240),), outline=(221, 201, 163, int(ap * 200)), width=1)
        bar_w = 760 * rate * ease(ap)
        is_player = nm == "安阳第一中学"
        d.rounded_rectangle([270, y + 16, 270 + bar_w, y + 46], radius=8, fill=(GOLD if is_player else ACCENT) + (int(ap * 120),))
        text(d, (288, y + 33), f"{i + 1}. {nm}", 24, BROWN if is_player else TEXT, int(ap * 255), "lm")
        text(d, (1016, y + 33), f"{int(rate * 100)}%", 22, GOLD if is_player else MUTED, int(ap * 255), "rm")
    a = fade(t, 2.4, 0.6)
    text(d, (W / 2, 640), "县级 · 市级 · 省级 · 全国 排行榜", 24, MUTED, int(a * 255), "ma")
    return frame


def scene_end(t):
    frame, d = new_frame()
    d.ellipse([W * 0.3, H * 0.15, W * 0.7, H * 0.55], fill=ACCENT + (26,))
    a = fade(t, 0.1, 0.7)
    text(d, (W / 2, 260), "高中校长模拟器", 72, BROWN, int(a * 255), "ma")
    a2 = fade(t, 0.8, 0.7)
    text(d, (W / 2, 370), "你的每一个选择，都会写进这所学校的历史", 28, TEXT, int(a2 * 255), "ma")
    a3 = fade(t, 1.6, 0.7)
    d.rounded_rectangle([W / 2 - 150, 440, W / 2 + 150, 500], radius=12, fill=GOLD + (int(a3 * 220),))
    text(d, (W / 2, 470), "现在，开始你的办学", 26, (255, 255, 255), int(a3 * 255), "mm")
    a4 = fade(t, 2.3, 0.6)
    text(d, (W / 2, 570), "v1.0.39 · 2000 - 2050", 18, MUTED, int(a4 * 255), "ma")
    return frame


SCENES = [
    (0, 6, scene_title, 0.7),
    (6, 12, scene_location, 0.5),
    (12, 19, scene_campus, 0.5),
    (19, 26, scene_gaokao, 0.5),
    (26, 32, scene_daily, 0.5),
    (32, 38, scene_rank, 0.5),
    (38, 44, scene_end, 0.8),
]


def render(t):
    for start, end, fn, fade_len in SCENES:
        if start <= t < end:
            local = t - start
            img = fn(local)
            # 场景淡入/淡出
            fi = min(1, local / fade_len)
            fo = min(1, (end - t) / fade_len)
            alpha = min(fi, fo)
            if alpha < 1:
                white = Image.new("RGBA", (W, H), (247, 238, 218, 255))
                img = Image.blend(white, img, alpha)
            return img.convert("RGB")
    return scene_end(6)


def main():
    total = DUR * FPS
    cmd = [
        "ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-pix_fmt", "yuv420p", OUT,
    ]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for i in range(total):
        t = i / FPS
        img = render(t)
        p.stdin.write(img.tobytes())
        if i % 120 == 0:
            print(f"frame {i}/{total}", flush=True)
    p.stdin.close()
    p.wait()
    print("saved", OUT, round(os.path.getsize(OUT) / 1024, 1), "KB")


if __name__ == "__main__":
    main()
