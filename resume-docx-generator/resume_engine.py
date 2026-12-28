# -*- coding: utf-8 -*-
"""简历模板批量生成引擎
风格 A：极简蓝流式（▍节标 + 蓝色标题，可选头像位）
风格 B：黑灰商务式（白底 + 深灰黑姓名 + 中灰信息 + 底部粗线收边）
每套输出：风格A填写版 / 风格A示范版 / 风格B填写版 / 风格B示范版
英文版（外企）自动切换英文字体与文案；自检清单单独渲染。
"""
import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.enum.table import WD_ROW_HEIGHT_RULE
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

OUT_DIR = os.environ.get(
    "RESUME_OUT_DIR",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "output"),
)

# ---------- 颜色 ----------
SKY_HEX = "4A7EBB"
NAVY = RGBColor(0x2E, 0x5A, 0x8F)
BLUE_A = RGBColor(0x1F, 0x4E, 0x79)
DARK = RGBColor(0x41, 0x41, 0x41)
INK_HEAD = RGBColor(0x1F, 0x29, 0x37)   # 方案A 深灰黑
MID_GRAY = RGBColor(0x4B, 0x55, 0x63)   # 方案A 中灰
GRAY = RGBColor(0x8A, 0x8A, 0x8A)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def set_font(run, size=10.5, bold=False, color=DARK, name="微软雅黑", italic=False):
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)


def shade(p, hexcolor):
    pPr = p._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), hexcolor)
    pPr.append(shd)


def cell_shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), hexcolor)
    tcPr.append(shd)


def cell_borders(cell, style, color, size=8, sides=("top", "bottom", "left", "right")):
    tcPr = cell._tc.get_or_add_tcPr()
    borders = OxmlElement("w:tcBorders")
    for s in sides:
        b = OxmlElement(f"w:{s}")
        b.set(qn("w:val"), style)
        b.set(qn("w:sz"), str(size))
        b.set(qn("w:space"), "0")
        b.set(qn("w:color"), color)
        borders.append(b)
    tcPr.append(borders)


def para_border(p, side, hexcolor, size=8):
    pPr = p._p.get_or_add_pPr()
    pBdr = pPr.find(qn("w:pBdr"))
    if pBdr is None:
        pBdr = OxmlElement("w:pBdr")
        pPr.append(pBdr)
    b = OxmlElement(f"w:{side}")
    b.set(qn("w:val"), "single")
    b.set(qn("w:sz"), str(size))
    b.set(qn("w:space"), "2")
    b.set(qn("w:color"), hexcolor)
    pBdr.append(b)


def new_doc(english=False):
    doc = Document()
    for sec in doc.sections:
        sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
        sec.top_margin = sec.bottom_margin = Cm(1.1 if not english else 1.4)
        sec.left_margin = sec.right_margin = Cm(1.6)
    return doc


def para(doc, before=0, after=3, line=1.12, align=None):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    pf.line_spacing = line
    if align:
        p.alignment = align
    return p


def gray_note(doc, text, size=9):
    p = para(doc, after=4)
    r = p.add_run(text)
    set_font(r, size, color=GRAY, italic=True)
    return p


def bullet(doc, text, size=10.5, color=DARK, bold=False):
    p = para(doc, after=2)
    r = p.add_run("· " + text)
    set_font(r, size, color=color, bold=bold)
    return p


def section_A(doc, text):
    p = para(doc, before=7, after=3)
    r = p.add_run("▍" + text)
    set_font(r, 12, bold=True, color=BLUE_A)


def section_B(doc, text):
    p = para(doc, before=8, after=4)
    r = p.add_run(text)
    set_font(r, 12.5, bold=True, color=INK_HEAD)
    para_border(p, "bottom", "4B5563", 8)


def entry_head(doc, org, role_time, color=NAVY):
    p = para(doc, after=1)
    p.paragraph_format.tab_stops.add_tab_stop(Cm(16.6), WD_TAB_ALIGNMENT.RIGHT)
    r1 = p.add_run(org)
    set_font(r1, 10.5, bold=True, color=color)
    r2 = p.add_run("\t" + role_time)
    set_font(r2, 9.5, color=GRAY)
    return p


# ---------- 抬头 ----------
def header_A(doc, data, photo):
    p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=2)
    r = p.add_run(data["name"])
    set_font(r, 19, bold=True, color=BLUE_A)
    p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=2)
    r = p.add_run(data["intent"])
    set_font(r, 10)
    p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=3)
    r = p.add_run(data["contact"])
    set_font(r, 9.5)
    if photo:
        gray_note(doc, "提示：如投递岗位需要照片（国企/银行/形象类），在姓名右侧插入一寸证件照；互联网/技术/外企岗位建议不放。", 8.5)


def header_B(doc, data, photo):
    """方案A 黑灰商务：白底 + 深灰黑姓名 + 中灰信息 + 底部粗线收边"""
    tbl = doc.add_table(rows=1, cols=2 if photo else 1)
    tbl.autofit = False
    widths = (Cm(14.2), Cm(3.4)) if photo else (Cm(17.6),)
    for i, w in enumerate(widths):
        tbl.columns[i].width = w
        tbl.rows[0].cells[i].width = w
    tbl.rows[0].height = Cm(2.6)
    tbl.rows[0].height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
    left = tbl.rows[0].cells[0]
    cell_borders(left, "single", "1F2937", 12, sides=("bottom",))
    p = left.paragraphs[0]
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(data["name"])
    set_font(r, 19, bold=True, color=INK_HEAD)
    for line in data["b_lines"]:
        p = left.add_paragraph()
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(line)
        set_font(r, 9.5 if len(line) > 24 else 10, color=MID_GRAY)
    if photo:
        right = tbl.rows[0].cells[1]
        cell_borders(right, "dashed", "B0B8C4", 8)
        p = right.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(20)
        r = p.add_run(data.get("photo_label", "证件照"))
        set_font(r, 9, color=GRAY)
        p = right.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(data.get("photo_sub", "（可选，一寸）"))
        set_font(r, 8, color=GRAY)


# ---------- 主体渲染 ----------
def render_sections(doc, sections, style, english=False):
    """sections: [(title, hint_or_None, [(head_or_None, [items])...])]"""
    title_fn = section_B if style == "B" else section_A
    head_color = INK_HEAD if style == "B" else BLUE_A
    first = True
    for title, hint, groups in sections:
        if not first:
            pass
        title_fn(doc, title)
        if hint:
            gray_note(doc, hint, 8.5)
        for g in groups:
            if len(g) == 3:  # (a, b, [items]) 简写：前两项作 head
                head, items = (g[0], g[1]), g[2]
            else:
                head, items = g
            if head:
                entry_head(doc, head[0], head[1], head_color)
            for it in items:
                bullet(doc, it, 10.5)
        first = False


def build_resume(data, style, mode, with_photo, english=False):
    """mode: fill / sample"""
    doc = new_doc(english)
    body_key = "fill" if mode == "fill" else "sample"
    d = dict(data)
    d.update(data[body_key])
    photo = with_photo
    if style == "B":
        header_B(doc, d, photo)
    else:
        header_A(doc, d, photo)
    if mode == "fill":
        intro = d.get("fill_intro")
        if intro:
            gray_note(doc, intro, 9)
    render_sections(doc, d["sections"], style, english)
    if mode == "fill":
        gray_note(doc, d.get("fill_tail", "填写完成后请删除本行与各节灰色提示。简历控制在 1 页内。"), 8.5)
    else:
        p = para(doc, before=8, align=WD_ALIGN_PARAGRAPH.CENTER)
        tail = d.get("sample_tail")
        if not tail:
            tail = ("This is a sample resume created by MianShi TongGuanKa for reference only."
                    if english else
                    "本简历为「面试通关卡」虚拟人物示范稿，仅供写法参考，请勿直接投递")
        r = p.add_run("—— " + tail + " ——")
        set_font(r, 8.5, color=GRAY, italic=True)
    return doc


def build_checklist(data):
    """简历自检清单（非简历本体）"""
    doc = new_doc()
    p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=2)
    r = p.add_run("简历投递前自检清单")
    set_font(r, 17, bold=True, color=BLUE_A)
    p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=6)
    r = p.add_run("面试通关卡 · 共 " + str(sum(len(v) for v in data.values())) + " 项 · 投递前逐项打勾")
    set_font(r, 10, color=GRAY)
    for title, items in data.items():
        section_A(doc, title)
        for it in items:
            p = para(doc, after=2)
            r = p.add_run("☐  " + it)
            set_font(r, 10.5)
    doc.save(os.path.join(OUT_DIR, "10_简历投递自检清单.docx"))


def filename(idx, slug, style, mode):
    cn = {"A": "极简蓝", "B": "黑灰商务"}[style]
    md = {"fill": "填写版", "sample": "示范版"}[mode]
    return f"{idx:02d}_{slug}_{cn}_{md}.docx"


def build_set(s):
    """s: dict(id, slug, photo, english, fill, sample)"""
    outs = []
    for style in ("A", "B"):
        for mode in ("fill", "sample"):
            doc = build_resume(s, style, mode, s["photo"], s.get("english", False))
            fn = filename(s["id"], s["slug"], style, mode)
            path = os.path.join(OUT_DIR, fn)
            doc.save(path)
            outs.append(path)
    return outs
