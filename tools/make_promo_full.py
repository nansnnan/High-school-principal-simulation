#!/usr/bin/env python3
"""详细功能宣传视频：逐功能讲解 + 对应画面（PIL 逐帧 + ffmpeg）。"""
import os, math, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1280, 720, 24
OUT = os.path.expanduser("~/workspace/docs/promo_full.mp4")

BG1, BG2 = (247, 238, 218), (231, 213, 178)
BROWN, TEXT, MUTED = (107, 74, 34), (63, 52, 39), (139, 122, 94)
ACCENT, GOLD, GREEN, RED = (176, 122, 58), (168, 103, 26), (79, 125, 74), (179, 69, 47)
CARD, LINE = (253, 248, 236), (221, 201, 163)

FONT_PATHS = [
    ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 0),
    ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", 0),
]
FONT_PATH = next((p for p, _ in FONT_PATHS if os.path.exists(p)), None)
_cache = {}


def font(size):
    if size not in _cache:
        _cache[size] = ImageFont.truetype(FONT_PATH, size, index=0) if FONT_PATH else ImageFont.load_default()
    return _cache[size]


def gradient(w, h, c1, c2):
    img = Image.new("RGBA", (w, h), c1 + (255,))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (255,))
    return img


BASE = gradient(W, H, BG1, BG2)
rnd = __import__("random").Random(2024)


def ease(t):
    return 1 - (1 - t) ** 3


def fade(t, start, dur):
    if t < start:
        return 0.0
    if t >= start + dur:
        return 1.0
    return (t - start) / dur


def text(d, xy, s, size, color, alpha=255, anchor="la"):
    if alpha <= 0:
        return
    d.text(xy, s, font=font(size), fill=color + (int(alpha),), anchor=anchor)


def wrap(s, size, maxw):
    out, line = [], ""
    for ch in s:
        if ch == "\n":
            out.append(line); line = ""; continue
        if d_measure(line + ch, size) > maxw:
            out.append(line); line = ch
        else:
            line += ch
    if line:
        out.append(line)
    return out


_m = ImageDraw.Draw(Image.new("RGB", (1, 1)))


def d_measure(s, size):
    return _m.textlength(s, font=font(size))


def card(d, box, radius=14, fill=CARD, outline=LINE, width=2, alpha=255):
    d.rounded_rectangle(box, radius=radius, fill=fill + (alpha,), outline=outline + (alpha,), width=width)


def pill(d, x, y, label, color, size=16, pad=10):
    tw = d_measure(label, size)
    d.rounded_rectangle([x, y, x + tw + pad * 2, y + size + 10], radius=(size + 10) // 2, fill=color + (40,), outline=color + (120,), width=1)
    text(d, (x + pad, y + 5), label, size, color, 235)


def bar(d, x, y, w, h, pct, color, alpha=255):
    d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=(236, 225, 203, alpha))
    d.rounded_rectangle([x, y, x + max(2, w * pct), y + h], radius=h // 2, fill=color + (alpha,))


# ---------------- 场景绘制 ----------------
# 右侧画布区域
RX, RY, RW, RH = 640, 200, 570, 420


def panel(x, y, w, h, title=None, alpha=255):
    card(d, [x, y, x + w, y + h], 16, CARD, LINE, 2, alpha)
    if title:
        d.rounded_rectangle([x, y, x + w, y + 44], radius=16, fill=(235, 222, 196, alpha))
        text(d, (x + 18, y + 12), title, 18, BROWN, alpha)


def scene_location(t):
    p = fade(t, 0.2, 1.2)
    panel(RX, RY, RW, RH, "选择立校地点", int(255 * p))
    pts = [(700, 330), (790, 290), (900, 320), (1010, 280), (1120, 350)]
    for i in range(len(pts)):
        a = fade(t, 0.5 + i * 0.2, 0.4)
        if a <= 0:
            continue
        if i > 0:
            d.line([pts[i - 1], pts[i]], fill=ACCENT + (int(a * 120),), width=3)
        x, y = pts[i]
        d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=ACCENT + (int(a * 30),))
        d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=GOLD + (int(a * 220),))
    text(d, (RX + 24, RY + 70), "省 → 地级市 → 县 / 区", 18, MUTED, int(230 * p))
    for i, (nm, sub) in enumerate([("河南省", "省份"), ("安阳市", "地级市"), ("安阳县", "县级")]):
        a = fade(t, 1.2 + i * 0.35, 0.4)
        card(d, [RX + 24, RY + 110 + i * 74, RX + 330, RY + 170 + i * 74], 10, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (RX + 40, RY + 124 + i * 74), nm, 24, TEXT, int(255 * a))
        text(d, (RX + 250, RY + 132 + i * 74), sub, 16, MUTED, int(200 * a))
    a = fade(t, 2.6, 0.6)
    card(d, [RX + 370, RY + 120, RX + 540, RY + 300], 14, (246, 235, 210), GOLD, 2, int(255 * a))
    text(d, (RX + 455, RY + 150), "校名", 18, MUTED, int(220 * a), "ma")
    text(d, (RX + 455, RY + 190), "安阳", 26, BROWN, int(255 * a), "ma")
    text(d, (RX + 455, RY + 226), "第一中学", 26, BROWN, int(255 * a), "ma")
    text(d, (RX + 455, RY + 266), "可关闭地名前缀", 14, MUTED, int(200 * a), "ma")


def scene_time(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "时间与倍速", int(255 * p))
    a = fade(t, 0.5, 0.6)
    text(d, (RX + 40, RY + 80), "2000.07.01", 34, BROWN, int(255 * a))
    text(d, (RX + 40, RY + 126), "— 2050.06.30", 24, MUTED, int(220 * a))
    # 时间轴
    d.line([RX + 40, RY + 200, RX + 530, RY + 200], fill=LINE + (255,), width=4)
    prog = (t / 8.0) % 1
    d.line([RX + 40, RY + 200, RX + 40 + 490 * prog, RY + 200], fill=ACCENT + (255,), width=4)
    d.ellipse([RX + 34 + 490 * prog, RY + 194, RX + 46 + 490 * prog, RY + 206], fill=GOLD + (255,))
    # 倍速按钮
    speeds = ["0.1x", "0.5x", "1x", "4x", "64x"]
    for i, s in enumerate(speeds):
        a2 = fade(t, 0.9 + i * 0.15, 0.4)
        x = RX + 40 + i * 100
        card(d, [x, RY + 260, x + 82, RY + 306], 8, (246, 235, 210), LINE, 1, int(255 * a2))
        text(d, (x + 41, RY + 272), s, 18, ACCENT if s == "1x" else TEXT, int(255 * a2), "ma")
    text(d, (RX + 40, RY + 340), "1x = 每秒 1 游戏分钟，0.1x 与现实同步", 16, MUTED, int(220 * fade(t, 1.8, 0.5)))


def scene_facilities(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "校园设施建设", int(255 * p))
    items = ["教学楼", "宿舍", "食堂", "实验楼", "图书馆", "体育馆", "运动场", "艺术楼", "医务室", "心理室"]
    for i, nm in enumerate(items):
        a = fade(t, 0.4 + i * 0.1, 0.35)
        if a <= 0:
            continue
        cx = RX + 60 + (i % 5) * 105
        cy = RY + 90 + (i // 5) * 150
        card(d, [cx - 42, cy - 34, cx + 42, cy + 60], 12, (250, 244, 230), LINE, 1, int(255 * a))
        # 简笔建筑
        d.rectangle([cx - 20, cy + 4, cx + 20, cy + 34], fill=(216, 196, 152, int(255 * a)), outline=(154, 123, 79, int(255 * a)))
        d.polygon([(cx - 26, cy + 4), (cx, cy - 18), (cx + 26, cy + 4)], fill=(143, 107, 63, int(255 * a)))
        text(d, (cx, cy + 46), nm, 14, TEXT, int(255 * a), "ma")
    text(d, (RX + 40, RY + 380), "10 类设施分级建设，影响容量、教学与健康", 16, MUTED, int(220 * fade(t, 1.4, 0.5)))


def scene_recruit(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "招生：中考分数线", int(255 * p))
    a = fade(t, 0.5, 0.6)
    text(d, (RX + 40, RY + 80), "录取分数线", 18, MUTED, int(220 * a))
    text(d, (RX + 40, RY + 112), "480", 46, ACCENT, int(255 * a))
    bar(d, RX + 40, RY + 190, 480, 10, 0.64, GOLD, int(255 * a))
    d.ellipse([RX + 40 + 480 * 0.64 - 8, RY + 186, RX + 40 + 480 * 0.64 + 8, RY + 202], fill=BROWN + (int(255 * a),))
    for i, (k, v) in enumerate([("本县考生", "6,842"), ("达线人数", "612"), ("预计录取", "96")]):
        a2 = fade(t, 1.0 + i * 0.2, 0.4)
        card(d, [RX + 40 + i * 170, RY + 240, RX + 190 + i * 170, RY + 340], 12, (250, 244, 230), LINE, 1, int(255 * a2))
        text(d, (RX + 115 + i * 170, RY + 270), v, 28, BROWN, int(255 * a2), "ma")
        text(d, (RX + 115 + i * 170, RY + 310), k, 15, MUTED, int(220 * a2), "ma")
    text(d, (RX + 40, RY + 370), "分数线越高生源越好，但人数越少；新校竞争不过老校", 16, MUTED, int(220 * fade(t, 1.8, 0.5)))


def scene_student(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "学生档案", int(255 * p))
    a = fade(t, 0.4, 0.5)
    text(d, (RX + 40, RY + 72), "李明 · 男 · 16 岁 · 高一（3）班", 20, TEXT, int(255 * a))
    pill(d, RX + 40, RY + 106, "物理类（化学/生物）", GREEN, 14)
    pill(d, RX + 250, RY + 106, "自律", ACCENT, 14)
    text(d, (RX + 40, RY + 150), "中考成绩 512 · 想上 华中科技大学 · 计算机", 16, MUTED, int(220 * a))
    subs = [("语文", 0.72), ("数学", 0.81), ("英语", 0.68), ("物理", 0.76), ("化学", 0.7), ("生物", 0.66)]
    for i, (s, v) in enumerate(subs):
        a2 = fade(t, 0.8 + i * 0.12, 0.35)
        x = RX + 40 + (i % 2) * 250
        y = RY + 190 + (i // 2) * 46
        text(d, (x, y), s, 15, TEXT, int(255 * a2))
        bar(d, x + 50, y + 4, 170, 10, v, ACCENT, int(255 * a2))
    # 状态
    st = [("心理：平淡", 0.55, GREEN), ("健康：健康", 0.82, GREEN), ("压力：中等", 0.45, GOLD)]
    for i, (nm, v, c) in enumerate(st):
        a3 = fade(t, 1.6 + i * 0.2, 0.4)
        y = RY + 330 + i * 30
        text(d, (RX + 40, y), nm, 14, MUTED, int(220 * a3))
        bar(d, RX + 150, y + 3, 200, 9, v, c, int(255 * a3))


def scene_behavior(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "学生行为动态", int(255 * p))
    rows = [
        ("08:12", "王芳在语文课上认真记笔记（语文 +0.1）"),
        ("10:40", "张伟去走廊接了杯热水（健康 +0.3）"),
        ("12:05", "刘洋在食堂和同学边吃边聊"),
        ("15:20", "陈静举手想去厕所，被严厉的老师拒绝了"),
        ("21:30", "赵敏在晚自习整理错题，发现一个漏洞"),
    ]
    for i, (tm, tx) in enumerate(rows):
        a = fade(t, 0.5 + i * 0.35, 0.4)
        y = RY + 70 + i * 58
        card(d, [RX + 26, y, RX + 544, y + 46], 8, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (RX + 38, y + 14), tm, 14, MUTED, int(220 * a))
        d.ellipse([RX + 92, y + 18, RX + 100, y + 26], fill=ACCENT + (int(255 * a),))
        text(d, (RX + 108, y + 13), tx, 14, TEXT, int(255 * a))
    text(d, (RX + 40, RY + 380), "课堂、生理、心理、出糗……多种行为实时滚动", 16, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_avatar(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "学生形象（按季节校服）", int(255 * p))
    imgs = [
        ("assets/student_summer2.jpg", "夏季 短袖+短裤/裙"),
        ("assets/student_autumn.jpg", "秋季 长袖+长裤"),
        ("assets/student_winter.jpg", "冬季 棉服+长裤"),
    ]
    for i, (path, label) in enumerate(imgs):
        a = fade(t, 0.4 + i * 0.45, 0.5)
        if a <= 0:
            continue
        try:
            im = Image.open(os.path.expanduser("~/workspace/" + path)).convert("RGBA")
        except Exception:
            continue
        im.thumbnail((175, 110))
        x = RX + 30 + i * 180
        y = RY + 90
        im = im.resize((175, 110))
        overlay.paste(im, (x, y), im)
        d.rounded_rectangle([x, y, x + 175, y + 110], radius=8, outline=LINE + (int(255 * a),), width=2)
        text(d, (x + 87, y + 124), label, 14, TEXT, int(255 * a), "ma")


# 全局当前帧与绘图对象
frame = None
d = None
overlay = None


def scene_teacher(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "教师队伍", int(255 * p))
    rows = [("王建国", "数学", "高级", "2 班 / 96 人", "班主任", GREEN),
            ("李晓红", "语文", "一级", "2 班 / 94 人", "", GOLD),
            ("张伟", "英语", "一级", "3 班 / 140 人", "疲劳", RED),
            ("刘敏", "物理", "二级", "1 班 / 48 人", "", GOLD)]
    for i, (nm, sub, ttl, load, tag, c) in enumerate(rows):
        a = fade(t, 0.5 + i * 0.3, 0.4)
        y = RY + 70 + i * 62
        card(d, [RX + 26, y, RX + 544, y + 50], 8, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (RX + 40, y + 14), nm, 16, TEXT, int(255 * a))
        text(d, (RX + 150, y + 15), sub + " · " + ttl, 13, MUTED, int(220 * a))
        text(d, (RX + 320, y + 15), load, 13, TEXT, int(255 * a))
        if tag:
            pill(d, RX + 460, y + 11, tag, c, 12, 8)
    text(d, (RX + 40, RY + 350), "每班唯一班主任 · 教师最多 2 班/100 人 · 超限疲劳", 16, MUTED, int(220 * fade(t, 1.8, 0.5)))


def scene_classstaff(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "班级师资分配", int(255 * p))
    subs = ["语", "数", "英", "物", "化", "生", "政", "史", "地"]
    for i, s in enumerate(subs):
        a = fade(t, 0.4 + i * 0.1, 0.35)
        text(d, (RX + 40 + i * 56, RY + 66), s, 16, MUTED, int(220 * a))
    for r in range(3):
        a = fade(t, 1.0 + r * 0.25, 0.4)
        y = RY + 100 + r * 62
        card(d, [RX + 26, y, RX + 544, y + 50], 8, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (RX + 36, y + 15), f"{r + 1}01 班", 15, BROWN, int(255 * a))
        for i in range(9):
            ok = not (r == 1 and i == 4)
            d.rounded_rectangle([RX + 100 + i * 48, y + 12, RX + 140 + i * 48, y + 38], radius=5,
                                fill=(200, 218, 190, int(255 * a)) if ok else (235, 190, 180, int(255 * a)))
            text(d, (RX + 120 + i * 48, y + 17), "✓" if ok else "缺", 14, (60, 90, 60) if ok else (150, 50, 40), int(255 * a), "ma")


def scene_timetable(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "课程表与作息", int(255 * p))
    a = fade(t, 0.5, 0.5)
    text(d, (RX + 40, RY + 66), "高三年级 · 连堂", 16, MUTED, int(220 * a))
    cells = ["语文", "语文", "数学", "数学", "英语", "英语", "物理", "物理", "自习"]
    for i, c in enumerate(cells):
        a2 = fade(t, 0.8 + i * 0.08, 0.3)
        x = RX + 40 + i * 54
        color = (236, 225, 203) if c == "自习" else (214, 228, 200)
        d.rounded_rectangle([x, RY + 90, x + 50, RY + 140], radius=6, fill=color + (int(255 * a2),), outline=LINE + (int(255 * a2),))
        text(d, (x + 25, RY + 107), c, 14, TEXT, int(255 * a2), "ma")
    text(d, (RX + 40, RY + 170), "作息：走读 / 住宿分设，放假前一天不上晚自习", 16, MUTED, int(220 * fade(t, 1.4, 0.5)))
    # 作息条
    for i, (nm, w) in enumerate([("早读", 40), ("上午课", 180), ("午休", 80), ("下午课", 180), ("晚自习", 90)]):
        a3 = fade(t, 1.6 + i * 0.15, 0.4)
        x = RX + 40
        for j in range(i):
            x += [40, 180, 80, 180, 90][j] * 1.1
        d.rounded_rectangle([x, RY + 210, x + w * 1.1, RY + 246], radius=6, fill=ACCENT + (int(70 * a3),), outline=ACCENT + (int(160 * a3),))
        text(d, (x + w * 0.55, RY + 222), nm, 13, TEXT, int(255 * a3), "ma")


def scene_exam(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "考试与校内排名", int(255 * p))
    ox, oy, gw, gh = RX + 50, RY + 330, 460, 200
    d.line([ox, oy, ox + gw, oy], fill=LINE + (255,), width=2)
    d.line([ox, oy, ox, oy - gh], fill=LINE + (255,), width=2)
    prog = min(1, t / 2)
    for i in range(8):
        h = gh * (0.35 + 0.5 * (i / 7)) * ease(prog)
        x = ox + 20 + i * 55
        d.rounded_rectangle([x, oy - h, x + 38, oy], radius=4, fill=ACCENT + (150,))
    text(d, (RX + 40, RY + 66), "3 天后公布年段排名 · 支持按单科排序", 16, MUTED, int(220 * fade(t, 0.6, 0.5)))
    for i in range(3):
        a = fade(t, 1.4 + i * 0.3, 0.4)
        y = RY + 350 + i * 24
        text(d, (RX + 40, y), f"第 {i + 1} 名  陈同学  总分 {690 - i * 12}", 14, TEXT, int(255 * a))


def scene_activity(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "校园活动", int(255 * p))
    items = [("艺术节", "节目单 · 直播", (214, 190, 226)), ("运动会", "14 个项目 · 奖牌榜", (200, 218, 190)), ("研学", "县级 / 地级市", (240, 220, 180))]
    for i, (nm, sub, c) in enumerate(items):
        a = fade(t, 0.5 + i * 0.35, 0.4)
        x = RX + 40 + i * 180
        card(d, [x, RY + 100, x + 160, RY + 300], 14, (250, 244, 230), LINE, 1, int(255 * a))
        d.ellipse([x + 50, RY + 130, x + 110, RY + 190], fill=c + (int(255 * a),))
        text(d, (x + 80, RY + 210), nm, 20, BROWN, int(255 * a), "ma")
        text(d, (x + 80, RY + 244), sub, 13, MUTED, int(220 * a), "ma")
    text(d, (RX + 40, RY + 350), "运动会前三名获金银铜牌，破纪录另有证书", 16, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_gaokao(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "高考分数线", int(255 * p))
    ox, oy, gw, gh = RX + 50, RY + 340, 470, 210
    d.line([ox, oy, ox + gw, oy], fill=LINE + (255,), width=2)
    d.line([ox, oy, ox, oy - gh], fill=LINE + (255,), width=2)
    prog = min(1, t / 2.2)
    pts1, pts2 = [], []
    for i in range(12):
        x = ox + gw * i / 11
        v1 = oy - gh * (0.45 + 0.18 * math.sin(i / 2))
        v2 = oy - gh * (0.2 + 0.12 * math.sin(i / 2 + 1))
        pts1.append((x, v1)); pts2.append((x, v2))
    n = max(1, int(prog * 11))
    for i in range(n):
        d.line([pts1[i], pts1[i + 1]], fill=ACCENT + (255,), width=3)
        d.line([pts2[i], pts2[i + 1]], fill=GREEN + (255,), width=3)
    text(d, (RX + 40, RY + 66), "特殊类型线", 14, ACCENT, 230)
    text(d, (RX + 160, RY + 66), "本科线", 14, GREEN, 230)
    text(d, (RX + 40, RY + 360), "各省分数线不同 · 2003/2022 备用卷难度更高", 15, MUTED, int(220 * fade(t, 1.4, 0.5)))


def scene_985(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "985 录取名单", int(255 * p))
    rows = [("张伟", "男", "物理类", "清华大学", "计算机科学与技术"),
            ("李娜", "女", "历史类", "复旦大学", "法学"),
            ("王强", "男", "物理类", "上海交通大学", "电子信息工程"),
            ("陈静", "女", "历史类", "中国人民大学", "新闻学")]
    for i, r in enumerate(rows):
        a = fade(t, 0.5 + i * 0.28, 0.4)
        y = RY + 66 + i * 54
        card(d, [RX + 24, y, RX + 546, y + 46], 8, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (RX + 36, y + 13), r[0], 15, BROWN, int(255 * a))
        text(d, (RX + 110, y + 14), r[1] + " · " + r[2], 13, MUTED, int(220 * a))
        text(d, (RX + 280, y + 13), r[3], 15, TEXT, int(255 * a))
        text(d, (RX + 420, y + 14), r[4], 13, ACCENT, int(230 * a))
    text(d, (RX + 40, RY + 350), "展示姓名、性别、选科、大学与专业，另汇总一本/本科人数", 15, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_rank(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "排行榜（县 / 市 / 省 / 全国）", int(255 * p))
    rows = [("市第一中学", 0.78), ("实验高级中学", 0.63), ("安阳第一中学", 0.52), ("平阳中学", 0.41), ("第三中学", 0.30)]
    for i, (nm, v) in enumerate(rows):
        a = fade(t, 0.5 + i * 0.25, 0.4)
        y = RY + 70 + i * 60
        isp = nm == "安阳第一中学"
        card(d, [RX + 24, y, RX + 546, y + 48], 8, (250, 244, 230), LINE, 1, int(255 * a))
        d.rounded_rectangle([RX + 120, y + 14, RX + 120 + 360 * v * ease(a), y + 34], radius=6, fill=(GOLD if isp else ACCENT) + (int(120 * a),))
        text(d, (RX + 36, y + 13), f"{i + 1}. {nm}", 15, BROWN if isp else TEXT, int(255 * a))
        text(d, (RX + 510, y + 13), f"{int(v * 100)}%", 15, GOLD if isp else MUTED, int(255 * a), "ra")
    text(d, (RX + 40, RY + 380), "6 月 30 日高考放榜后更新（2020 年为 7 月 23 日）", 15, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_repeat(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "复读机制", int(255 * p))
    a = fade(t, 0.5, 0.5)
    text(d, (RX + 40, RY + 90), "高三学生", 20, TEXT, int(255 * a))
    text(d, (RX + 40, RY + 190), "高考失利", 20, MUTED, int(255 * a))
    text(d, (RX + 40, RY + 290), "选择复读", 20, ACCENT, int(255 * a))
    d.line([RX + 160, RY + 105, RX + 160, RY + 300], fill=ACCENT + (int(120 * a),), width=3)
    # 箭头循环
    for i in range(3):
        d.arc([RX + 120, RY + 60 + i * 90, RX + 220, RY + 140 + i * 90], 200, 340, fill=GOLD + (int(180 * a),), width=3)
    text(d, (RX + 280, RY + 90), "回到高三再读一年", 16, TEXT, int(255 * a))
    text(d, (RX + 280, RY + 130), "成绩可能上升，也可能下滑", 16, MUTED, int(220 * a))
    text(d, (RX + 280, RY + 170), "最多复读两次", 16, ACCENT, int(255 * a))


def scene_map(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "四级地图", int(255 * p))
    # 简笔地图
    d.rectangle([RX + 30, RY + 70, RX + 540, RY + 360], fill=(231, 240, 226, int(255 * p)), outline=LINE + (int(255 * p),), width=2)
    for i in range(8):
        a = fade(t, 0.5 + i * 0.12, 0.3)
        x = RX + 70 + (i * 73) % 470
        y = RY + 110 + (i * 47) % 220
        d.ellipse([x, y, x + 6, y + 6], fill=ACCENT + (int(200 * a),))
    text(d, (RX + 40, RY + 380), "本县 / 地级市 / 本省 / 全国 · 支持缩放与查看其他学校", 15, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_weather(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "天气与气候", int(255 * p))
    days = ["今天", "明", "三", "四", "五", "六", "日"]
    ws = [("晴", "24°", GOLD), ("多云", "22°", MUTED), ("雨", "18°", (90, 120, 150)), ("雪", "-6°", (110, 130, 160)),
          ("晴", "20°", GOLD), ("阴", "16°", MUTED), ("晴", "23°", GOLD)]
    for i, (nm, temp, c) in enumerate(ws):
        a = fade(t, 0.4 + i * 0.1, 0.3)
        x = RX + 30 + i * 75
        card(d, [x, RY + 80, x + 64, RY + 190], 8, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (x + 32, RY + 96), days[i], 12, MUTED, int(220 * a), "ma")
        text(d, (x + 32, RY + 122), nm[0], 22, c, int(255 * a), "ma")
        text(d, (x + 32, RY + 158), temp, 14, TEXT, int(255 * a), "ma")
    text(d, (RX + 40, RY + 230), "未来七日预报 · 按经纬度生成 · 极寒地区冬季低于 -30℃", 15, MUTED, int(220 * fade(t, 1.2, 0.5)))
    pill(d, RX + 40, RY + 270, "暴雨/暴雪/沙尘/台风/极端温度 → 停课", RED, 14)


def scene_daynight(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "昼夜与校服", int(255 * p))
    a = fade(t, 0.5, 0.6)
    # 太阳/月亮
    d.ellipse([RX + 60, RY + 100, RX + 130, RY + 170], fill=GOLD + (int(255 * a),))
    d.ellipse([RX + 400, RY + 100, RX + 470, RY + 170], fill=(110, 120, 160, int(255 * a)))
    d.ellipse([RX + 382, RY + 88, RX + 448, RY + 154], fill=(250, 244, 230, int(255 * a)))
    # 昼夜条
    bar(d, RX + 60, RY + 220, 430, 16, 0.6, ACCENT, int(255 * a))
    text(d, (RX + 60, RY + 250), "06:20 日出", 13, MUTED, int(220 * a))
    text(d, (RX + 440, RY + 250), "18:30 日落", 13, MUTED, int(220 * a), "ra")
    text(d, (RX + 275, RY + 300), "日照长短影响学生心情", 17, TEXT, int(255 * fade(t, 1.2, 0.5)), "ma")
    text(d, (RX + 275, RY + 340), "南方两套校服，北方三套（含冬季棉服）", 15, MUTED, int(220 * fade(t, 1.6, 0.5)), "ma")


def scene_radio(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "校园广播站", int(255 * p))
    a = fade(t, 0.5, 0.5)
    text(d, (RX + 40, RY + 70), "今日歌单（8:00 起显示在大屏）", 16, MUTED, int(220 * a))
    songs = [("《青花瓷》", "101 班 张三", "3:30"), ("《稻香》", "102 班 李四", "3:20"), ("《夜曲》", "103 班 王五", "4:05")]
    for i, (s, who, dur) in enumerate(songs):
        a2 = fade(t, 0.8 + i * 0.3, 0.35)
        y = RY + 110 + i * 56
        card(d, [RX + 26, y, RX + 544, y + 44], 8, (250, 244, 230), LINE, 1, int(255 * a2))
        text(d, (RX + 40, y + 12), s, 16, BROWN, int(255 * a2))
        text(d, (RX + 230, y + 14), who, 14, MUTED, int(220 * a2))
        text(d, (RX + 500, y + 14), dur, 14, TEXT, int(255 * a2), "ra")
    text(d, (RX + 40, RY + 300), "下午大课间播放 · 悬浮显示歌名与进度", 15, MUTED, int(220 * fade(t, 1.6, 0.5)))
    # 悬浮条
    a3 = fade(t, 2.0, 0.5)
    card(d, [RX + 80, RY + 340, RX + 490, RY + 390], 20, (58, 44, 28), (90, 70, 40), 2, int(255 * a3))
    text(d, (RX + 100, RY + 355), "《青花瓷》  101 班 张三", 15, (255, 210, 122), int(255 * a3))
    text(d, (RX + 400, RY + 355), "0:09 / 3:30", 14, (255, 230, 168), int(255 * a3), "ma")


def scene_finance(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "学校收入", int(255 * p))
    items = [("食堂净收入", 0.42, ACCENT), ("财政拨款", 0.28, GREEN), ("学费", 0.14, GOLD), ("住宿费/书本费", 0.1, RED), ("校服/其他", 0.06, MUTED)]
    for i, (nm, v, c) in enumerate(items):
        a = fade(t, 0.5 + i * 0.2, 0.4)
        y = RY + 80 + i * 56
        text(d, (RX + 40, y + 4), nm, 15, TEXT, int(255 * a))
        bar(d, RX + 190, y + 8, 320, 12, v * 2.4, c, int(255 * a))
        text(d, (RX + 520, y + 4), f"{int(v * 100)}%", 14, MUTED, int(220 * a), "ra")
    text(d, (RX + 40, RY + 370), "2012 年起内蒙古免学费、免书本费", 15, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_rules(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "行为准则与校规", int(255 * p))
    a = fade(t, 0.5, 0.5)
    text(d, (RX + 40, RY + 66), "行为分", 16, MUTED, int(220 * a))
    text(d, (RX + 120, RY + 58), "72", 40, ACCENT, int(255 * a))
    for i, (nm, pen) in enumerate([("迟到", "-5"), ("上课看小说", "-10"), ("携带手机", "-20"), ("早恋", "-30（双方）"), ("考试作弊", "-30"), ("顶撞老师", "-50")]):
        a2 = fade(t, 0.8 + i * 0.18, 0.35)
        y = RY + 120 + i * 42
        text(d, (RX + 40, y), nm, 15, TEXT, int(255 * a2))
        text(d, (RX + 300, y), pen, 15, RED if i > 2 else MUTED, int(255 * a2), "ra")
    text(d, (RX + 40, RY + 390), "50 记过 · 30 记大过 · 10 留校察看 · 0 开除流程", 14, MUTED, int(220 * fade(t, 1.8, 0.5)))


def scene_opinion(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "舆论事件", int(255 * p))
    a = fade(t, 0.5, 0.5)
    card(d, [RX + 40, RY + 80, RX + 530, RY + 220], 12, (250, 240, 230), (200, 150, 120), 2, int(255 * a))
    text(d, (RX + 60, RY + 96), "舆论：网传食堂使用劣质食材", 18, RED, int(255 * a))
    text(d, (RX + 60, RY + 140), "选择：置之不理 / 出面解释 / 压制热度", 15, TEXT, int(255 * a))
    text(d, (RX + 60, RY + 176), "网络时代越晚，传播越快、影响越大", 14, MUTED, int(220 * a))
    text(d, (RX + 40, RY + 250), "重大舆论：极低概率，声誉可一天损失九成", 15, RED, int(230 * fade(t, 1.2, 0.5)))
    text(d, (RX + 40, RY + 300), "2015 前传播慢，2023 后迅速发酵", 15, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_events(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "随机事件与时代背景", int(255 * p))
    evs = [("2003", "非典停课", (200, 190, 220)), ("2008", "北京奥运", (200, 218, 190)), ("2012", "内蒙古免学费", (240, 220, 180)),
           ("2020", "新冠停课 · 高考推迟", (220, 200, 190)), ("2025", "新高考", (200, 210, 230))]
    for i, (y, nm, c) in enumerate(evs):
        a = fade(t, 0.5 + i * 0.3, 0.4)
        x = RX + 30 + (i % 3) * 180
        yy = RY + 80 + (i // 3) * 140
        card(d, [x, yy, x + 160, yy + 110], 12, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (x + 80, yy + 20), y, 22, BROWN, int(255 * a), "ma")
        text(d, (x + 80, yy + 62), nm, 13, TEXT, int(255 * a), "ma")


def scene_boarding(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "住宿制度", int(255 * p))
    for i, (nm, desc) in enumerate([("全走读", "无住宿，通勤"), ("走宿混校", "部分住宿"), ("全住宿", "全部住校")]):
        a = fade(t, 0.5 + i * 0.35, 0.4)
        x = RX + 40 + i * 175
        card(d, [x, RY + 100, x + 155, RY + 280], 12, (250, 244, 230), LINE, 1, int(255 * a))
        text(d, (x + 77, RY + 130), nm, 20, BROWN, int(255 * a), "ma")
        text(d, (x + 77, RY + 180), desc, 14, MUTED, int(220 * a), "ma")
        d.rectangle([x + 55, RY + 210, x + 100, RY + 250], fill=(216, 196, 152, int(255 * a)))
        d.rectangle([x + 108, RY + 210, x + 130, RY + 250], fill=(200, 212, 176, int(255 * a)))
    text(d, (RX + 40, RY + 320), "住宿生有独立作息，仅周末和节假日可离校", 16, MUTED, int(220 * fade(t, 1.6, 0.5)))


def scene_needs(t):
    p = fade(t, 0.2, 1.0)
    panel(RX, RY, RW, RH, "学生需求", int(255 * p))
    needs = [("饮食", 0.72, ACCENT), ("睡眠", 0.55, GREEN), ("休息", 0.48, GOLD), ("如厕", 0.30, RED)]
    for i, (nm, v, c) in enumerate(needs):
        a = fade(t, 0.5 + i * 0.2, 0.4)
        y = RY + 90 + i * 70
        text(d, (RX + 40, y), nm, 18, TEXT, int(255 * a))
        bar(d, RX + 130, y + 4, 340, 14, v, c, int(255 * a))
        text(d, (RX + 500, y + 2), f"{int(v * 100)}", 15, MUTED, int(220 * a), "ra")
    text(d, (RX + 40, RY + 380), "长期不足会大幅拉低心理，甚至休学", 15, MUTED, int(220 * fade(t, 1.6, 0.5)))


# ---------------- 场景表 ----------------
SCENES = [
    ("办学起点", "从选择一座县城开始", ["在真实行政区划中选择省、市、县立校", "自定义校名，可保留或去掉地名前缀"], scene_location),
    ("时间推进", "2000 到 2050，五十年办学", ["时间自动前进，可暂停并调整倍速", "1x 为每秒 1 分钟，0.1x 与现实同步"], scene_time),
    ("校园建设", "十类设施，按需升级", ["教学楼决定班级容量，宿舍提供床位", "实验楼、图书馆、体育馆影响教学与健康"], scene_facilities),
    ("招生", "中考分数线决定生源", ["每年 7/1 放线，7/15 录取", "分数线越高生源越好，新校抢不过老校"], scene_recruit),
    ("学生档案", "每个学生都有完整数据", ["九科成绩，高一第一学期后选科", "性格、心理、健康、需求与理想大学"], scene_student),
    ("学生行为", "课堂、生理、心理实时呈现", ["行为附带即时影响，如学科 +0.1、健康 +0.3", "出糗、违纪等事件也会流动展示"], scene_behavior),
    ("学生形象", "按季节更换的校服", ["夏季短袖、秋季长袖、冬季棉服", "每年进入季节随机展示一张合影"], scene_avatar),
    ("教师队伍", "招聘、任课与班主任", ["每班唯一班主任，只能管本班", "教师最多带 2 个班或 100 人，超限疲劳"], scene_teacher),
    ("班级师资", "每门科目都有老师", ["缺科会拉低整体教学质量", "教师请假时由空闲教师临时代课"], scene_classstaff),
    ("课程与作息", "走读住宿分开，高三连堂", ["每天节数与每周课时可自定义", "自习优先排在下午第七至九节"], scene_timetable),
    ("考试与排名", "三天后公布年段排名", ["支持按总分或任意单科排序", "校内考试难度可自定义"], scene_exam),
    ("校园活动", "艺术节、运动会与研学", ["艺术节可网络直播提升声誉", "运动会 14 个项目，奖牌榜与校记录"], scene_activity),
    ("高考分数线", "各省不同，逐年走势", ["2025 年起区分历史/物理类", "2003、2022 使用备用卷，分数更低"], scene_gaokao),
    ("报考结果", "985 录取与一本本科", ["展示姓名、性别、选科、大学与专业", "同时汇总一本线与本科线人数"], scene_985),
    ("排行榜", "县级到全国", ["按一本率排序，展示本科率", "每年 6/30 放榜后更新"], scene_rank),
    ("复读", "再给自己一次机会", ["高考后可选择复读一年", "成绩可能提高，也可能下滑"], scene_repeat),
    ("地图", "本县到全国", ["四级地图展示其他学校", "支持缩放、拖拽与点击查看"], scene_map),
    ("天气气候", "七日预报与极端停课", ["按经纬度生成温度湿度", "暴雨暴雪沙尘台风或极温即停课"], scene_weather),
    ("昼夜与校服", "日照影响心情", ["按经纬度计算日出日落", "南方两套校服，北方三套"], scene_daynight),
    ("广播站", "每日歌单", ["8 点显示在大屏，课间播放", "下午课间后可编辑明日歌单"], scene_radio),
    ("学校收入", "食堂、住宿、书本与校服", ["食堂早中晚净收入，按月结算", "2012 年起内蒙古免学费与书本费"], scene_finance),
    ("行为准则", "行为分与校规", ["违纪扣分，扣完进入开除流程", "违规会在校门口大屏公示一周"], scene_rules),
    ("舆论事件", "网络发酵影响声誉", ["可选择解释或压制热度", "越接近现代，传播越快影响越大"], scene_opinion),
    ("时代背景", "真实历史事件穿插", ["非典、新冠停课，2020 高考推迟", "2003 起高考提前至 6 月 7 日"], scene_events),
    ("住宿制度", "走读、混校与全住宿", ["住宿生独立作息", "只有周末与节假日可离校"], scene_boarding),
    ("学生需求", "饮食、睡眠、休息、如厕", ["需求不足会大幅拉低心理", "食堂、宿舍、体育馆、教学楼可补充"], scene_needs),
]

INTRO = 6.0
SCENE_LEN = 9.0
OUTRO = 6.0


def scene_intro(t):
    new_frame()
    d.ellipse([W * 0.72, -H * 0.2, W * 1.25, H * 0.7], fill=ACCENT + (26,))
    d.ellipse([-W * 0.18, H * 0.55, W * 0.4, H * 1.25], fill=GREEN + (22,))
    a = fade(t, 0.2, 0.8)
    text(d, (W / 2, 245 - 20 * ease(a)), "高中校长模拟器", 88, BROWN, int(a * 255), "ma")
    a2 = fade(t, 1.0, 0.8)
    text(d, (W / 2, 370), "五十年办学 · 全功能详解", 34, ACCENT, int(a2 * 255), "ma")
    a3 = fade(t, 1.8, 0.8)
    text(d, (W / 2, 450), "27 个功能模块，逐一讲解", 22, MUTED, int(a3 * 255), "ma")
    return Image.alpha_composite(frame, overlay).convert("RGB")


def scene_outro(t):
    new_frame()
    d.ellipse([W * 0.3, H * 0.15, W * 0.7, H * 0.55], fill=ACCENT + (26,))
    a = fade(t, 0.1, 0.7)
    text(d, (W / 2, 250), "高中校长模拟器", 76, BROWN, int(a * 255), "ma")
    a2 = fade(t, 0.8, 0.7)
    text(d, (W / 2, 360), "你的每一个选择，都会写进这所学校的历史", 30, TEXT, int(a2 * 255), "ma")
    a3 = fade(t, 1.6, 0.7)
    d.rounded_rectangle([W / 2 - 170, 440, W / 2 + 170, 504], radius=14, fill=GOLD + (int(a3 * 230),))
    text(d, (W / 2, 472), "现在，开始你的办学", 28, (255, 255, 255), int(a3 * 255), "mm")
    a4 = fade(t, 2.2, 0.6)
    text(d, (W / 2, 580), "v1.0.39", 18, MUTED, int(a4 * 255), "ma")
    return Image.alpha_composite(frame, overlay).convert("RGB")


def new_frame():
    global frame, d, overlay
    frame = BASE.copy()
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    return frame, d


def total_duration():
    return INTRO + len(SCENES) * SCENE_LEN + OUTRO


def render(t):
    global frame, d, overlay
    if t < INTRO:
        return scene_intro(t).convert("RGB")
    t2 = t - INTRO
    idx = int(t2 // SCENE_LEN)
    if idx >= len(SCENES):
        return scene_outro(t - INTRO - len(SCENES) * SCENE_LEN).convert("RGB")
    local = t2 - idx * SCENE_LEN
    title, sub, points, fn = SCENES[idx]
    new_frame()
    # 顶部章节
    a = fade(local, 0.05, 0.5)
    text(d, (60, 60), f"{idx + 1:02d} / {len(SCENES):02d}", 16, MUTED, int(200 * a))
    d.line([60, 96, 700, 96], fill=GOLD + (int(120 * a),), width=2)
    text(d, (60, 120), title, 44, BROWN, int(255 * a))
    text(d, (60, 180), sub, 24, ACCENT, int(230 * a))
    for i, pt in enumerate(points):
        a2 = fade(local, 0.5 + i * 0.35, 0.5)
        y = 240 + i * 52
        d.ellipse([60, y + 8, 70, y + 18], fill=GOLD + (int(220 * a2),))
        text(d, (84, y), pt, 18, TEXT, int(255 * a2))
    # 右侧画面
    fn(local)
    # 底部进度条
    total = total_duration()
    prog = t / total
    d.rectangle([0, H - 6, W, H], fill=(230, 216, 190, 255))
    d.rectangle([0, H - 6, W * prog, H], fill=GOLD + (255,))
    # 淡入淡出
    fi = min(1, local / 0.6)
    fo = min(1, (SCENE_LEN - local) / 0.6)
    alpha = min(fi, fo)
    img = Image.alpha_composite(frame, overlay)
    if alpha < 1:
        white = Image.new("RGBA", (W, H), (247, 238, 218, 255))
        img = Image.blend(white, img, alpha)
    return img.convert("RGB")


def main():
    total = int(total_duration() * FPS)
    cmd = ["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "21",
           "-pix_fmt", "yuv420p", OUT]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for i in range(total):
        p.stdin.write(render(i / FPS).tobytes())
        if i % 240 == 0:
            print(f"frame {i}/{total}", flush=True)
    p.stdin.close()
    p.wait()
    print("saved", OUT, round(os.path.getsize(OUT) / 1024, 1), "KB", "duration", round(total_duration(), 1), "s")


if __name__ == "__main__":
    main()
