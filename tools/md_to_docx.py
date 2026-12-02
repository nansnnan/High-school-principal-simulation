#!/usr/bin/env python3
"""把《学生性格与行为事件》Markdown 转成带样式的 Word 文档。"""
import os, re
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

base = os.path.expanduser("~/workspace")
md_path = os.path.join(base, "docs/学生性格与行为事件.md")
docx_path = os.path.join(base, "docs/学生性格与行为事件.docx")

# 配色（浅黄书本风）
BROWN = RGBColor(0x6B, 0x4A, 0x22)
TEXT = RGBColor(0x3F, 0x34, 0x27)
MUTED = RGBColor(0x8B, 0x7A, 0x5E)
HEAD_BG = "EAD9B4"
ROW_BG = "FBF5E6"
ACCENT = RGBColor(0x8A, 0x5A, 0x1E)

FONT_CN = "微软雅黑"
FONT_BODY = "宋体"

doc = Document()

# 页面
sec = doc.sections[0]
sec.page_width = Cm(21.0)
sec.page_height = Cm(29.7)
sec.top_margin = Cm(2.2)
sec.bottom_margin = Cm(2.2)
sec.left_margin = Cm(2.4)
sec.right_margin = Cm(2.4)

# 默认样式
style = doc.styles["Normal"]
style.font.name = FONT_BODY
style.font.size = Pt(10.5)
style.font.color.rgb = TEXT
style._element.rPr.rFonts.set(qn("w:eastAsia"), FONT_BODY)
style.paragraph_format.line_spacing = 1.35
style.paragraph_format.space_after = Pt(3)


def set_run(run, size=10.5, color=TEXT, bold=False, font=FONT_BODY):
    run.font.name = font
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run._element.rPr.rFonts.set(qn("w:eastAsia"), font)


def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hexcolor)
    tcPr.append(shd)


def add_bottom_border(paragraph, color="C9B789", size=6):
    pPr = paragraph._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(size))
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), color)
    pbdr.append(bottom)
    pPr.append(pbdr)


def add_rich(paragraph, text, size=10, color=TEXT, bold_all=False, font=FONT_BODY):
    parts = re.split(r"(\*\*[^*]+\*\*)", text)
    for part in parts:
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            run = paragraph.add_run(part[2:-2])
            set_run(run, size, color, True, font)
        else:
            run = paragraph.add_run(part)
            set_run(run, size, color, bold_all, font)


def add_page_number(paragraph):
    run = paragraph.add_run()
    fldChar = OxmlElement("w:fldChar"); fldChar.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText"); instr.set(qn("xml:space"), "preserve"); instr.text = "PAGE"
    fldEnd = OxmlElement("w:fldChar"); fldEnd.set(qn("w:fldCharType"), "end")
    run._r.append(fldChar); run._r.append(instr); run._r.append(fldEnd)
    set_run(run, 9, MUTED)


# 页脚页码
footer_p = sec.footer.paragraphs[0]
footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
add_page_number(footer_p)

# 页眉
header_p = sec.header.paragraphs[0]
header_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = header_p.add_run("高中校长模拟器 · 学生性格与行为事件总览")
set_run(r, 8.5, MUTED)
add_bottom_border(header_p, "E0D2B0", 4)

# 封面
for _ in range(2):
    doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("高中校长模拟器"); set_run(r, 30, BROWN, True, FONT_CN)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("学生性格与行为事件总览"); set_run(r, 20, ACCENT, True, FONT_CN)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
add_bottom_border(p, "C9B789", 8)
for _ in range(10):
    doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("本文件由游戏源码自动提取生成，用于查看当前全部性格与行为/事件模板。")
set_run(r, 10.5, MUTED)
doc.add_page_break()

lines = open(md_path, encoding="utf-8").read().split("\n")
i = 0
first_h1 = True
while i < len(lines):
    line = lines[i]
    if not line.strip():
        i += 1
        continue
    if line.startswith("# "):
        if first_h1:
            first_h1 = False
            i += 1
            continue
        i += 1
    elif line.startswith("## "):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(16)
        h.paragraph_format.space_after = Pt(8)
        r = h.add_run(line[3:].strip())
        set_run(r, 16, BROWN, True, FONT_CN)
        add_bottom_border(h)
        i += 1
    elif line.startswith("### "):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(10)
        h.paragraph_format.space_after = Pt(4)
        r = h.add_run(line[4:].strip())
        set_run(r, 12.5, ACCENT, True, FONT_CN)
        i += 1
    elif line.startswith(">"):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Cm(0.4)
        r = p.add_run(line.lstrip("> ").strip())
        set_run(r, 10, MUTED)
        r.italic = True
        i += 1
    elif line.startswith("|"):
        rows = []
        while i < len(lines) and lines[i].startswith("|"):
            cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
            if not all(re.match(r"^[-: ]*$", c) for c in cells):
                rows.append(cells)
            i += 1
        if not rows:
            continue
        ncol = max(len(r) for r in rows)
        table = doc.add_table(rows=0, cols=ncol)
        table.style = "Table Grid"
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        for ri, row in enumerate(rows):
            cells = table.add_row().cells
            for ci in range(ncol):
                txt = row[ci] if ci < len(row) else ""
                cell = cells[ci]
                cell.text = ""
                cp = cell.paragraphs[0]
                cp.paragraph_format.space_after = Pt(1)
                if ri == 0:
                    add_rich(cp, txt, 9.5, TEXT, True, FONT_CN)
                    shade(cell, HEAD_BG)
                else:
                    add_rich(cp, txt, 9, TEXT)
                    if ri % 2 == 0:
                        shade(cell, ROW_BG)
        doc.add_paragraph()
    elif line.startswith("- "):
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(1.5)
        add_rich(p, line[2:].strip(), 10)
        i += 1
    else:
        p = doc.add_paragraph()
        add_rich(p, line.strip(), 10.5)
        i += 1

doc.save(docx_path)
print("saved", docx_path, round(os.path.getsize(docx_path) / 1024, 1), "KB")
