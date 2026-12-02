#!/usr/bin/env python3
"""从源码提取全部性格、行为、出糗与舆论事件，生成 Markdown 展示文件。"""
import re, os, json

base = os.path.expanduser("~/workspace")
data_js = open(os.path.join(base, "js/data.js"), encoding="utf-8").read()
sim_js = open(os.path.join(base, "js/sim.js"), encoding="utf-8").read()
ev_js = open(os.path.join(base, "js/events.js"), encoding="utf-8").read()

def arr_block(src, name):
    m = re.search(r"(?:const\s+|G\.)%s\s*=\s*\[(.*?)\n  \];" % name, src, re.S)
    return m.group(1) if m else ""

def obj_block(src, name):
    m = re.search(r"(?:const\s+|G\.)%s\s*=\s*\{(.*?)\n  \};" % name, src, re.S)
    return m.group(1) if m else ""

def tpl_texts(block):
    out = []
    for m in re.finditer(r"\((?:n|n, ok|n, st)\) => `([^`]*)`", block):
        t = m.group(1)
        t = re.sub(r"\$\{[^}]*\}", "某同学", t)
        out.append(t)
    return out

def tpl_by_key(block):
    # 按 key 切分
    res = {}
    for m in re.finditer(r"\n    ([a-zA-Z_]+): \[(.*?)\n    \],", block, re.S):
        res[m.group(1)] = tpl_texts(m.group(2))
    return res

lines = []
lines.append("# 学生性格与行为事件总览\n")
lines.append("> 本文件由源码自动提取，仅用于查看当前游戏中全部性格与行为/事件模板。\n")

# 性格
pers = []
for m in re.finditer(r'\{ k: "([^"]+)", n: "([^"]+)", desc: "([^"]*)", stress: ([\d.]+), psy: ([\d.]+), study: ([\d.]+), repeat: ([\d.]+), decay: ([\d.]+), vuln: ([\d.]+) \}', data_js):
    pers.append(m.groups())
lines.append("## 一、学生性格（共 %d 种）\n" % len(pers))
lines.append("| 性格 | 说明 | 压力倍率 | 心理恢复 | 学习效率 | 复读倾向 | 自然下降 | 需求受损 |")
lines.append("| --- | --- | --- | --- | --- | --- | --- | --- |")
for k, n, desc, stress, psy, study, repeat, decay, vuln in pers:
    lines.append("| %s | %s | %s | %s | %s | %s | %s | %s |" % (n, desc, stress, psy, study, repeat, decay, vuln))
lines.append("")

# 性格专属行为
pf = obj_block(data_js, "PERSON_FEED")
pm = {}
for m in re.finditer(r"\n    ([a-zA-Z_]+): \[(.*?)\],", pf, re.S):
    pm[m.group(1)] = re.findall(r'"([^"]*)"', m.group(2))
lines.append("## 二、性格专属行为（共 %d 条）\n" % sum(len(v) for v in pm.values()))
for k, n, *_ in pers:
    if pm.get(k):
        lines.append("- **%s**：%s" % (n, "；".join(pm[k])))
lines.append("")

# 普通行为模板
ft = obj_block(sim_js, "FEED_TEMPLATES")
fby = tpl_by_key(ft)
labels = {
    "class": "课堂", "pe": "体育课", "art": "音乐美术", "lab": "实验课", "exam": "考试",
    "break": "课间", "lunch": "午休食堂", "evening": "晚自习", "morning": "早读",
    "holiday": "假期", "online": "居家网课", "night": "夜间", "physiological": "生理",
    "mentalPos": "心理（正面）", "mentalNeg": "心理（负面）", "dorm": "宿舍", "library": "图书馆",
    "sport": "运动", "club": "社团", "social": "社交",
}
total_ft = sum(len(v) for v in fby.values())
lines.append("## 三、日常学生行为（共 %d 条）\n" % total_ft)
for k, v in fby.items():
    lines.append("### %s（%d 条）\n" % (labels.get(k, k), len(v)))
    for t in v:
        lines.append("- " + t)
    lines.append("")

# 夜间/课堂厕所
for name, label in [("NIGHT_TOILET", "夜间入寝（憋尿）"), ("CLASS_TOILET", "课堂如厕请求")]:
    blk = arr_block(sim_js, name)
    if name == "CLASS_TOILET":
        # 该类模板为「同意 / 拒绝」两个分支，分别列出
        agree, deny = [], []
        for m in re.finditer(r"\(n, ok\) => ok \? `([^`]*)` : `([^`]*)`", blk):
            agree.append(re.sub(r"\$\{[^}]*\}", "某同学", m.group(1)))
            deny.append(re.sub(r"\$\{[^}]*\}", "某同学", m.group(2)))
        ts = agree + deny
    else:
        ts = tpl_texts(blk)
    lines.append("### %s（%d 条）\n" % (label, len(ts)))
    for t in ts:
        lines.append("- " + t)
    lines.append("")

# 出糗
sh = tpl_texts(arr_block(sim_js, "SHAME_TEMPLATES"))
lines.append("## 四、出糗事件（共 %d 条）\n" % len(sh))
for t in sh:
    lines.append("- " + t)
lines.append("")

# 随机事件
events = []
for name in ["POOL", "EXTRA"]:
    blk = arr_block(ev_js, name)
    for m in re.finditer(r'type: "([^"]+)", weight: [\d.]+, title: "([^"]+)"', blk):
        events.append((m.group(1), m.group(2)))
lines.append("## 五、随机事件（共 %d 个）\n" % len(events))
tmap = {"campus": "校园", "money": "经费", "student": "学生", "competition": "竞争", "disaster": "灾害", "policy": "政策"}
for ty, title in events:
    lines.append("- [%s] %s" % (tmap.get(ty, ty), title))
lines.append("")

# 舆论
ops = []
for line in data_js.split("\n"):
    if "title: \"" not in line or "base: " not in line:
        continue
    mk = re.search(r'k: "([^"]+)"', line)
    mn = re.search(r'n: "([^"]+)"', line)
    mt = re.search(r'title: "([^"]+)"', line)
    mb = re.search(r"base: ([0-9]+)", line)
    bval = mb.group(1) if mb else ""
    if mk and mn and mt and bval:
        ops.append((mk.group(1), mn.group(1), mt.group(1), bval))
lines.append("## 六、舆论事件（共 %d 个）\n" % len(ops))
for k, n, title, bv in ops:
    lines.append("- **%s**（严重度 %s）：%s" % (n, bv, title))
lines.append("")

out = os.path.join(base, "docs")
os.makedirs(out, exist_ok=True)
path = os.path.join(out, "学生性格与行为事件.md")
open(path, "w", encoding="utf-8").write("\n".join(lines))
print("written", path, len(lines), "lines")
print("性格", len(pers), "性格行为", sum(len(v) for v in pm.values()), "日常行为", total_ft, "出糗", len(sh), "随机事件", len(events), "舆论", len(ops))
