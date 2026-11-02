from pathlib import Path
from datetime import datetime
from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "六爻解读_风雷益_买车.docx"

INK = "1E2A26"
MUTED = "686C64"
FAINT = "8A8E85"
VERMILION = "A43B2B"
GOLD = "A88550"
LINE = "D8CFBE"
CREAM = "F6F1E7"
CREAM_DARK = "ECE3D3"
WHITE = "FFFFFF"

CONTENT_WIDTH_CM = 16.6


def set_run_font(run, name="Songti SC", size=10.5, bold=None, color=None, italic=None):
    run.font.name = name
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    r_pr = run._element.get_or_add_rPr()
    r_fonts = r_pr.get_or_add_rFonts()
    r_fonts.set(qn("w:ascii"), name)
    r_fonts.set(qn("w:hAnsi"), name)
    r_fonts.set(qn("w:eastAsia"), name)


def configure_style(style, name, size, color, bold=False, before=0, after=4, line=1.45,
                    align=WD_ALIGN_PARAGRAPH.JUSTIFY, italic=False):
    style.font.name = name
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.italic = italic
    style.font.color.rgb = RGBColor.from_string(color)
    r_pr = style.element.get_or_add_rPr()
    r_fonts = r_pr.get_or_add_rFonts()
    r_fonts.set(qn("w:ascii"), name)
    r_fonts.set(qn("w:hAnsi"), name)
    r_fonts.set(qn("w:eastAsia"), name)
    fmt = style.paragraph_format
    fmt.space_before = Pt(before)
    fmt.space_after = Pt(after)
    fmt.line_spacing = line
    fmt.alignment = align


def add_paragraph_border(paragraph, color=LINE, size=6, space=4, side="bottom"):
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = p_pr.find(qn("w:pBdr"))
    if p_bdr is None:
        p_bdr = OxmlElement("w:pBdr")
        p_pr.append(p_bdr)
    border = OxmlElement(f"w:{side}")
    border.set(qn("w:val"), "single")
    border.set(qn("w:sz"), str(size))
    border.set(qn("w:space"), str(space))
    border.set(qn("w:color"), color)
    p_bdr.append(border)


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_cell_margins(cell, top=80, bottom=80, start=120, end=120):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = tc_pr.find(qn("w:tcMar"))
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for edge, value in (("top", top), ("bottom", bottom), ("start", start), ("end", end)):
        node = OxmlElement(f"w:{edge}")
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")
        tc_mar.append(node)


def set_table_cell_margins(table, top=80, bottom=80, start=120, end=120):
    tbl_pr = table._tbl.tblPr
    existing = tbl_pr.find(qn("w:tblCellMar"))
    if existing is not None:
        tbl_pr.remove(existing)
    cell_mar = OxmlElement("w:tblCellMar")
    for edge, value in (("top", top), ("bottom", bottom), ("start", start), ("end", end)):
        node = OxmlElement(f"w:{edge}")
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")
        cell_mar.append(node)
    tbl_pr.append(cell_mar)


def set_table_width(table, width_cm):
    width_dxa = int(width_cm / 2.54 * 1440)
    tbl_pr = table._tbl.tblPr
    tbl_w = tbl_pr.find(qn("w:tblW"))
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(width_dxa))
    tbl_w.set(qn("w:type"), "dxa")
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tbl_pr.append(layout)
    for column in table.columns:
        column.width = Cm(width_cm / len(table.columns))


def set_table_borders(table, color=LINE, size=4):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        node = OxmlElement(f"w:{edge}")
        node.set(qn("w:val"), "single")
        node.set(qn("w:sz"), str(size))
        node.set(qn("w:space"), "0")
        node.set(qn("w:color"), color)
        borders.append(node)
    tbl_pr.append(borders)


def set_cell_borders(cell, color=LINE, size=4, left_only=False, left_color=None, left_size=None):
    tc_pr = cell._tc.get_or_add_tcPr()
    borders = OxmlElement("w:tcBorders")
    for edge in ("top", "left", "bottom", "right"):
        node = OxmlElement(f"w:{edge}")
        if left_only and edge != "left":
            node.set(qn("w:val"), "nil")
        else:
            node.set(qn("w:val"), "single")
            node.set(qn("w:sz"), str(left_size if edge == "left" and left_size else size))
            node.set(qn("w:space"), "0")
            node.set(qn("w:color"), left_color if edge == "left" and left_color else color)
        borders.append(node)
    tc_pr.append(borders)


def prevent_row_split(row):
    tr_pr = row._tr.get_or_add_trPr()
    tr_pr.append(OxmlElement("w:cantSplit"))


def repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tr_pr.append(OxmlElement("w:tblHeader"))


def set_column_widths(table, widths_cm):
    for index, width in enumerate(widths_cm):
        table.columns[index].width = Cm(width)
        for cell in table.columns[index].cells:
            cell.width = Cm(width)


def set_table_cell_text(cell, text, bold=False, color=INK, size=9, align=WD_ALIGN_PARAGRAPH.LEFT,
                        font="Songti SC"):
    cell.text = ""
    paragraph = cell.paragraphs[0]
    paragraph.alignment = align
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.paragraph_format.line_spacing = 1.18
    set_cell_margins(cell)
    set_run_font(paragraph.add_run(str(text)), name=font, size=size, bold=bold, color=color)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER


def add_data_table(doc, headers, rows, widths_cm, header_fill=CREAM_DARK, font_size=9,
                   aligns=None, first_col_bold=False):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.autofit = False
    set_table_width(table, sum(widths_cm))
    set_column_widths(table, widths_cm)
    set_table_borders(table)
    set_table_cell_margins(table)

    header_row = table.rows[0]
    repeat_table_header(header_row)
    prevent_row_split(header_row)
    for index, header in enumerate(headers):
        cell = header_row.cells[index]
        set_cell_shading(cell, header_fill)
        set_table_cell_text(cell, header, bold=True, size=8.5, color=INK,
                            align=WD_ALIGN_PARAGRAPH.CENTER, font="PingFang SC")

    for row_values in rows:
        row = table.add_row()
        prevent_row_split(row)
        for index, value in enumerate(row_values):
            cell = row.cells[index]
            align = aligns[index] if aligns else WD_ALIGN_PARAGRAPH.LEFT
            set_table_cell_text(
                cell,
                value,
                bold=first_col_bold and index == 0,
                size=font_size,
                color=INK,
                align=align,
            )
    return table


def add_callout(doc, title, lines=None, body=None, fill=CREAM, accent=VERMILION):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.autofit = False
    set_table_width(table, CONTENT_WIDTH_CM)
    set_table_cell_margins(table, top=150, bottom=150, start=220, end=200)
    cell = table.cell(0, 0)
    cell.width = Cm(CONTENT_WIDTH_CM)
    set_cell_shading(cell, fill)
    set_cell_borders(cell, left_only=True, left_color=accent, left_size=24)
    cell.text = ""
    paragraph = cell.paragraphs[0]
    paragraph.paragraph_format.space_after = Pt(5 if lines or body else 0)
    set_run_font(paragraph.add_run(title), name="PingFang SC", size=9, bold=True, color=accent)

    if body:
        body_p = cell.add_paragraph()
        body_p.paragraph_format.space_after = Pt(0)
        body_p.paragraph_format.line_spacing = 1.5
        set_run_font(body_p.add_run(body), name="Songti SC", size=10.5, color=INK)

    for label, text in lines or []:
        p = cell.add_paragraph()
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.42
        set_run_font(p.add_run(f"{label}  "), name="PingFang SC", size=9, bold=True, color=accent)
        set_run_font(p.add_run(text), name="Songti SC", size=10, color=INK)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(0)
    spacer.paragraph_format.line_spacing = 1
    set_run_font(spacer.add_run(""), size=1)
    return table


def add_small_note(doc, text):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(3)
    paragraph.paragraph_format.space_after = Pt(14)
    paragraph.paragraph_format.line_spacing = 1.35
    set_run_font(paragraph.add_run(text), name="PingFang SC", size=8, color=FAINT)
    return paragraph


def add_h1(doc, text):
    paragraph = doc.add_paragraph(text, style="H1CN")
    paragraph.paragraph_format.keep_with_next = True
    add_paragraph_border(paragraph, color=GOLD, size=8, space=5)
    return paragraph


def add_h2(doc, text):
    paragraph = doc.add_paragraph(text, style="H2CN")
    paragraph.paragraph_format.keep_with_next = True
    return paragraph


def add_body(doc, text, after=4):
    paragraph = doc.add_paragraph(text, style="BodyCN")
    paragraph.paragraph_format.space_after = Pt(after)
    return paragraph


def add_lead_body(doc, label, text):
    paragraph = doc.add_paragraph(style="BodyCN")
    set_run_font(paragraph.add_run(f"{label}  "), name="PingFang SC", size=10, bold=True, color=VERMILION)
    set_run_font(paragraph.add_run(text), name="Songti SC", size=10.5, color=INK)
    return paragraph


def add_bullet(doc, text, label=None):
    paragraph = doc.add_paragraph(style="List Bullet")
    paragraph.paragraph_format.space_after = Pt(3)
    paragraph.paragraph_format.line_spacing = 1.4
    if label:
        set_run_font(paragraph.add_run(f"{label}："), name="PingFang SC", size=9.5, bold=True, color=VERMILION)
    set_run_font(paragraph.add_run(text), name="Songti SC", size=10.5, color=INK)
    return paragraph


def add_rule(doc, color=GOLD, size=8, before=2, after=10):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(before)
    paragraph.paragraph_format.space_after = Pt(after)
    add_paragraph_border(paragraph, color=color, size=size, space=1)
    return paragraph


def add_page_field(paragraph):
    set_run_font(paragraph.add_run("第 "), name="PingFang SC", size=8, color=FAINT)
    run = paragraph.add_run()
    set_run_font(run, name="PingFang SC", size=8, color=FAINT)
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instruction = OxmlElement("w:instrText")
    instruction.set(qn("xml:space"), "preserve")
    instruction.text = " PAGE "
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instruction)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)
    set_run_font(paragraph.add_run(" 页"), name="PingFang SC", size=8, color=FAINT)


def configure_document():
    doc = Document()
    now = datetime.now()
    doc.core_properties.title = "六爻解读记录：风雷益 之 风火家人"
    doc.core_properties.subject = "近期是否应该买车 · 专项解读"
    doc.core_properties.author = "玄枢"
    doc.core_properties.last_modified_by = "玄枢"
    doc.core_properties.keywords = "六爻, 纳甲, 风雷益, 风火家人, 买车"
    doc.core_properties.comments = "依据用户提供的卦象整理的整体解读与买车专项解读。"
    doc.core_properties.created = now
    doc.core_properties.modified = now
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(1.9)
    section.left_margin = Cm(2.2)
    section.right_margin = Cm(2.2)
    section.header_distance = Cm(0.9)
    section.footer_distance = Cm(0.9)
    section.different_first_page_header_footer = True

    normal = doc.styles["Normal"]
    configure_style(normal, "Songti SC", 10.5, INK, after=4, line=1.5)

    styles = doc.styles
    configure_style(styles.add_style("Overline", 1), "PingFang SC", 9, VERMILION, bold=True,
                    after=10, line=1.1, align=WD_ALIGN_PARAGRAPH.LEFT)
    configure_style(styles.add_style("TitleCN", 1), "Songti SC", 30, INK, bold=False,
                    before=0, after=8, line=1.12, align=WD_ALIGN_PARAGRAPH.LEFT)
    configure_style(styles.add_style("SubtitleCN", 1), "Songti SC", 17, VERMILION,
                    after=8, line=1.35, align=WD_ALIGN_PARAGRAPH.LEFT)
    configure_style(styles.add_style("CoverLead", 1), "PingFang SC", 10.5, MUTED,
                    after=8, line=1.45, align=WD_ALIGN_PARAGRAPH.LEFT)
    configure_style(styles.add_style("H1CN", 1), "PingFang SC", 15, INK, bold=True,
                    before=18, after=10, line=1.2, align=WD_ALIGN_PARAGRAPH.LEFT)
    configure_style(styles.add_style("H2CN", 1), "PingFang SC", 12, VERMILION, bold=True,
                    before=12, after=5, line=1.25, align=WD_ALIGN_PARAGRAPH.LEFT)
    configure_style(styles.add_style("BodyCN", 1), "Songti SC", 10.5, INK,
                    after=4, line=1.55)
    configure_style(styles.add_style("SmallCN", 1), "PingFang SC", 8.5, MUTED,
                    after=3, line=1.3, align=WD_ALIGN_PARAGRAPH.LEFT)
    configure_style(styles.add_style("QuoteCN", 1), "Songti SC", 10.5, MUTED,
                    after=3, line=1.55, align=WD_ALIGN_PARAGRAPH.LEFT)

    for style_name in ("List Bullet", "List Number"):
        style = styles[style_name]
        configure_style(style, "Songti SC", 10.5, INK, after=3, line=1.4,
                        align=WD_ALIGN_PARAGRAPH.LEFT)
        style.paragraph_format.left_indent = Cm(0.7)
        style.paragraph_format.first_line_indent = Cm(-0.35)

    header = section.header
    header.is_linked_to_previous = False
    header_p = header.paragraphs[0]
    header_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header_p.paragraph_format.space_after = Pt(4)
    set_run_font(header_p.add_run("玄枢 · 六爻解读记录"), name="PingFang SC", size=8, color=FAINT)
    add_paragraph_border(header_p, color=LINE, size=4, space=3)

    footer = section.footer
    footer.is_linked_to_previous = False
    footer_p = footer.paragraphs[0]
    footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_page_field(footer_p)

    first_header = section.first_page_header
    first_header.is_linked_to_previous = False
    first_header.paragraphs[0].text = ""
    first_footer = section.first_page_footer
    first_footer.is_linked_to_previous = False
    first_footer.paragraphs[0].text = ""
    return doc


def build_cover(doc):
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(42)
    set_run_font(spacer.add_run(""), size=1)

    overline = doc.add_paragraph(style="Overline")
    overline.add_run("玄 枢   ·   六 爻 研 习")
    add_rule(doc, color=VERMILION, size=10, before=8, after=18)

    doc.add_paragraph("六爻解读记录", style="TitleCN")
    doc.add_paragraph("风雷益 之 风火家人", style="SubtitleCN")
    lead = doc.add_paragraph("近期是否应该买车 · 专项解读", style="CoverLead")
    lead.paragraph_format.space_after = Pt(24)

    meta_table = doc.add_table(rows=0, cols=2)
    meta_table.alignment = WD_TABLE_ALIGNMENT.LEFT
    meta_table.autofit = False
    set_table_width(meta_table, CONTENT_WIDTH_CM)
    set_column_widths(meta_table, [3.2, 13.4])
    set_table_cell_margins(meta_table, top=55, bottom=55, start=0, end=80)
    rows = [
        ("问事", "近期是否应该买车"),
        ("主卦", "风雷益"),
        ("变卦", "风火家人"),
        ("动爻", "六三独动"),
        ("日月", "戊戌月 · 丙子日（按 2026-10-29 复原）"),
        ("旬空", "申、酉"),
    ]
    for label, value in rows:
        row = meta_table.add_row()
        prevent_row_split(row)
        set_cell_borders(row.cells[0], left_only=True, left_color=CREAM, left_size=0)
        set_cell_borders(row.cells[1], left_only=True, left_color=CREAM, left_size=0)
        set_table_cell_text(row.cells[0], label, bold=True, size=8.5, color=FAINT,
                            font="PingFang SC")
        set_table_cell_text(row.cells[1], value, size=10, color=INK)

    doc.add_paragraph()
    add_callout(
        doc,
        "阅读说明",
        body="本记录依据你提供的卦象复原，整理整体卦象与买车专项两次解读。六爻解读属传统文化象征分析，不构成投资、法律或医疗建议；重大决定仍应以现实信息、现金流与专业意见为准。",
    )

    tail = doc.add_paragraph()
    tail.paragraph_format.space_before = Pt(24)
    tail.paragraph_format.space_after = Pt(0)
    tail.alignment = WD_ALIGN_PARAGRAPH.LEFT
    set_run_font(tail.add_run("整理日期  2026 年 10 月 29 日"), name="PingFang SC", size=8.5, color=FAINT)
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def build_chart_section(doc):
    add_h1(doc, "一、盘面复原")
    add_body(doc,
             "主卦为风雷益，巽宫木，三世卦，世在三爻、应在六爻；六三独动，变风火家人。按 2026 年 10 月 29 日（丙午年、戊戌月、丙子日）复原，旬空在申、酉。")
    add_small_note(doc, "如实际起卦日期不同，六神、旬空与月建应以原盘为准。")

    headers = ["爻位", "六神", "本卦 · 风雷益", "状态", "变卦 · 风火家人"]
    rows = [
        ("上九", "青龙", "兄弟 辛卯木", "应", "—"),
        ("九五", "玄武", "子孙 辛巳火", "—", "—"),
        ("六四", "白虎", "妻财 辛未土", "—", "—"),
        ("六三", "腾蛇", "妻财 庚辰土", "世 · 动 · 月破", "父母 己亥水"),
        ("六二", "勾陈", "兄弟 庚寅木", "—", "—"),
        ("初九", "朱雀", "父母 庚子水", "临日", "—"),
    ]
    aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER,
              WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER,
              WD_ALIGN_PARAGRAPH.LEFT]
    add_data_table(doc, headers, rows, [1.4, 1.6, 5.2, 3.2, 5.2], aligns=aligns)
    add_small_note(doc,
                   "伏神：官鬼辛酉金伏于六三腾蛇之下。丙子日属甲戌旬，申酉空，故伏神同时落空。")

    add_callout(
        doc,
        "盘面要点",
        lines=[
            ("月建 / 日辰", "戊戌土 / 丙子水；本卦属巽宫木。戌土为妻财，子水为父母。"),
            ("世爻", "六三妻财庚辰土，月破、发动，化父母己亥水。"),
            ("应爻", "上九兄弟辛卯木，克世；应临青龙，外部一方表面体面。"),
            ("伏神", "官鬼辛酉金伏于腾蛇之下，且逢旬空。"),
            ("文书", "初爻父母庚子水临日、临朱雀；变爻又为父母亥水。"),
        ],
    )

    add_h1(doc, "二、第一次解读：整体卦象")
    add_callout(
        doc,
        "总断",
        body="先破后整，宜守不宜扩。此卦不是单纯的失去，而是旧的财路、关系模式或合作条件已经被冲破，事情要转入合同、家人 / 团队内部重新定规矩。短期不宜扩张，按程序、文书和明确边界处理，可“无咎”。",
    )

    add_h2(doc, "1. 主卦与变卦")
    add_body(doc,
             "风雷益，上巽风、下震雷，风雷相益，主行动、扩张、借势；变风火家人，上巽风、下离火，主家宅、团队、内部秩序与亲密关系。由益入家人，意味着事情的发展方向从“向外求增益”转为“向内理关系、定规矩”。")

    add_h2(doc, "2. 世应、财爻与动变")
    add_lead_body(doc, "世爻月破",
                  "六三妻财庚辰土持世，代表你自己和所持资源。妻财持世本是有利，但辰土被月建戌土冲，成月破，说明这份财、关系或资源目前根基不稳，容易反复、被冲散或临时变卦。")
    add_lead_body(doc, "财化父母",
                  "六三发动，化父母己亥水。财化父，最直接的含义是钱转为车、合同、手续或责任；也说明这件事最终要落到书面和程序上，不能只靠口头承诺。")
    add_lead_body(doc, "应克世",
                  "应爻上九兄弟辛卯木克世。应爻代表对方、卖方或外部条件；兄弟克世，提示对方可能分利、压价、增加你的成本，或在谈判中占据更有利的位置。应临青龙，表面体面、正规，但条件未必宽松。")

    add_h2(doc, "3. 伏神与隐性压力")
    add_body(doc,
             "官鬼不上卦，伏于六三腾蛇之下。官鬼可代表压力、责任、职位、竞争、贷款、审批，也可代表感情中的男性角色。伏而不显，说明核心问题还没有完全摆到桌面上；腾蛇主缠绕、焦虑、信息不明。")
    add_body(doc,
             "若按丙子日排，伏神辛酉金落旬空。空不是没有，而是“尚未落实、尚未显化”。逢申、酉出空，或三爻再被冲动时，隐性压力容易浮出水面。此时最忌靠猜测，应主动核实信息。")

    add_h2(doc, "4. 分场景")
    add_lead_body(doc, "财运 / 合作",
                  "财爻持世却月破，短期现金流或利润不稳定；应爻兄弟克世，合作方可能分利或转嫁成本。宜控制支出、核对账目、把报价和违约责任写清，不宜追加不可逆投入。")
    add_lead_body(doc, "感情 / 家宅",
                  "妻财月破而动，关系容易转入现实责任、家人意见、证件或居住安排等议题；腾蛇伏官鬼，说明有未说出口的压力或外部牵绊。需要把话说明白，不能靠猜。")
    add_lead_body(doc, "工作 / 文书",
                  "官鬼伏而空，职位或权责尚未真正落实；父母临日，文书、资格、流程反而是突破口。先拿到书面确认，再投入资源。")

    add_h2(doc, "5. 行动建议")
    add_bullet(doc, "当前最忌追加投入或做不可逆承诺，先稳住现金流和现有关系。", "先补破，不扩张")
    add_bullet(doc, "合同、责任、交付、费用、违约条件都写清楚。此卦父母爻强，文书就是护身符。", "一切落纸")
    add_bullet(doc, "伏官鬼加腾蛇，说明有些问题还没摆到桌面上。直接核对对方真实意图、审批条件和潜在竞争。", "核实隐性压力")
    add_bullet(doc, "团队、家庭或合作关系里，先把边界定清，再谈和气。", "内部先立规矩")
    add_bullet(doc, "以实际起卦日为准，逢申、酉出空，或辰、戌再冲之时，往往是信息显化、事情定调的节点。", "留意应期")

    add_callout(
        doc,
        "卦爻辞参照",
        lines=[
            ("益卦六三", "益之用凶事，无咎。有孚中行，告公用圭。"),
            ("家人卦九三", "家人嗃嗃，悔厉吉；妇子嘻嘻，终吝。"),
            ("合看", "借处理麻烦而成事，关键在诚信、中道、正式程序与内部规矩；宁可先严后宽，不可一味含糊放纵。"),
        ],
    )


def build_car_section(doc):
    add_h1(doc, "三、第二次解读：近期是否应该买车")
    add_callout(
        doc,
        "结论",
        body="可以买，但不建议近期仓促成交。未来一两周适合看车、试驾、查记录、谈条件，但不宜急着交大额定金或签长期贷款。若条件允许，立冬后（约 11 月 8 日）月破解除，再做决定会更稳。",
    )
    add_body(doc,
             "以父母爻为车，妻财为购车款，官鬼为贷款、手续与隐性风险，兄弟为费用与竞争，应爻为车行或卖方。以此看，车源和手续是有的，真正的阻力在资金、议价位置和尚未显化的风险。")

    add_h2(doc, "1. 用神取法")
    add_data_table(
        doc,
        ["术语", "在买车问题中的含义"],
        [
            ("父母", "车辆本身、合同、发票、上牌与证件手续"),
            ("妻财", "购车款、现金流、贷款月供与可承受预算"),
            ("官鬼", "贷款条件、审批、交通事故、隐性责任与风险"),
            ("兄弟", "附加费用、竞争买家、卖方分利与议价压力"),
            ("应爻", "车行、卖方、交易对手与外部条件"),
            ("世爻", "你自己、你的资金状态与谈判位置"),
        ],
        [3.0, 13.6],
        aligns=[WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT],
        first_col_bold=True,
    )
    add_small_note(doc, "六爻取用并非机械对应；本表用于把卦中信息落到买车决策的具体环节。")

    add_h2(doc, "2. 卦理依据")
    add_bullet(doc, "初爻父母庚子水临日、临朱雀，说明车、合同、报价和手续信息都很明显，市场上不缺可选车辆。", "父母为车")
    add_bullet(doc, "世持妻财却月破，预算、现金流或议价位置不稳；车价、附加费或后续开支容易把流动资金冲散。", "财爻持世")
    add_bullet(doc, "六三动化父母己亥水，钱最终会转成车、合同和手续，也就是“现金变资产”，但同时会锁住流动性。", "财化父母")
    add_bullet(doc, "应爻兄弟辛卯木克世，车行或卖方更占优势，需防金融服务费、保险捆绑、加装与竞争买家。", "应克世")
    add_bullet(doc, "伏神官鬼辛酉金藏于腾蛇之下且旬空，隐性风险尚未完全暴露；二手车尤其要查事故、水泡、火烧、调表、抵押与维修记录。", "伏神官鬼")
    add_bullet(doc, "四爻妻财辛未土临白虎，又与月建戌土相刑，除购车款外，还要把保险、保养、维修、停车与折旧算进去。", "后续成本")
    add_bullet(doc, "变卦家人，提示这辆车与家庭使用、家庭预算或家人意见有关；最好把现金流和用车需求说清楚，不要临时拍板。", "家人之象")

    add_h2(doc, "3. 时机判断")
    add_data_table(
        doc,
        ["时间节点", "卦理", "建议"],
        [
            ("现在 — 11 月 7 日", "戌月，世爻辰土月破，伏神酉金空亡", "不宜仓促交大额定金或签长期贷款；以看车、试驾、查记录为主"),
            ("11 月 6 — 7 日", "申、酉日，伏神出空，隐性信息容易显化", "适合核车况、问清贷款与保险费用、检查合同条款"),
            ("11 月 8 日立冬后", "进入亥月，辰土不再受戌冲，月破解除", "信息更清楚，再按现金流与实际车况决定是否成交"),
        ],
        [3.8, 6.6, 6.2],
        aligns=[WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT],
        first_col_bold=True,
    )
    add_small_note(doc, "以上日期按 2026 年丙子日盘面推算；若实际起卦日期不同，应以原盘应期为准。")
    add_callout(
        doc,
        "时机口诀",
        body="看车可以提前，定车不宜提前；申酉日查清隐情，立冬后再定盘。",
    )

    add_h2(doc, "4. 可以买 / 建议缓一缓")
    add_data_table(
        doc,
        ["可以买", "建议缓一缓"],
        [
            ("全款或月供压力很小，不影响应急资金", "需要低首付、长期贷款或透支应急资金"),
            ("车辆权属、车况、里程与维修记录清楚", "二手车记录不全，或卖方回避关键问题"),
            ("价格、保险、上牌与附加费用透明", "车商催单，或以“今天不定就没了”施压"),
            ("家庭用车需求明确，家人意见一致", "主要为了面子、比较或一时冲动"),
        ],
        [8.3, 8.3],
        aligns=[WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT],
    )

    add_h2(doc, "5. 验车与签约清单")
    add_data_table(
        doc,
        ["核验项", "要点"],
        [
            ("权属", "登记证、行驶证、抵押/查封状态、过户次数"),
            ("车况", "第三方检测、事故/水泡/火烧、结构件与底盘"),
            ("里程", "保养记录、OBD 数据、轮胎与内饰磨损是否一致"),
            ("贷款", "实际年化利率、手续费、提前还款与违约条款"),
            ("保险", "险种、保额、是否捆绑销售、出险记录"),
            ("上牌", "购置税、上牌费、交付时间与随车文件"),
            ("合同", "总价、附加费、交付标准、退订与违约责任"),
        ],
        [3.2, 13.4],
        aligns=[WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT],
        first_col_bold=True,
    )

    add_h2(doc, "6. 本次结论")
    add_callout(
        doc,
        "一句话",
        body="这卦不是“不能买车”，而是“车可以买，钱和合同不能急”。先看车、查记录、算总成本；过了本月再谈成交，会比现在仓促下单更有利。",
    )


def build_closing_section(doc):
    add_h1(doc, "四、综合建议")
    add_bullet(doc, "当前最忌追加投入或做不可逆承诺，先稳住现金流和现有关系。", "先补破，不扩张")
    add_bullet(doc, "合同、责任、交付、费用、违约条件都写清楚；文书是此卦最有力的护身符。", "一切落纸")
    add_bullet(doc, "伏官鬼与腾蛇之下，说明还有未显化的压力。不要靠猜，直接核实对方意图、审批条件和潜在竞争。", "核实隐性压力")
    add_bullet(doc, "由益入家人，事情最终要回到内部秩序。团队、家庭或合作关系里，先把边界定清，再谈和气。", "内部先立规矩")
    add_bullet(doc, "若确有买车刚需，可先看车、试驾与比价；把大额定金、贷款和最终签约放在立冬后再决定。", "以立冬为观察节点")

    add_callout(
        doc,
        "总建议",
        body="守中、理文书、稳内部。若能把破掉的根基补起来，益卦六三言“无咎”；若继续靠情绪、口头承诺或面子推进，则月破与应克世会放大损失。",
    )

    add_h1(doc, "附录：术语简释")
    add_data_table(
        doc,
        ["术语", "简释"],
        [
            ("月破", "爻支被月建所冲，主散、裂、反复、难成；若有日合或动而逢合，可有一定救应。"),
            ("伏神", "本卦缺失的六亲，从本宫首卦中取出，伏于对应爻下。主未显之事、隐性压力或潜在条件。"),
            ("旬空", "日柱所在旬中轮空的两个地支。空主尚未落实、暂时不实，逢出空或填实时容易显化。"),
            ("腾蛇", "六神之一，主缠绕、焦虑、惊扰、信息不明与反复思虑。"),
            ("应克世", "应爻五行克制世爻，常表示对方、外部条件或交易对手占据主动。"),
            ("财化父", "动爻由妻财变为父母，常表示钱转为文书、合同、手续、责任或固定资产。"),
            ("父母爻", "主文书、合同、证件、消息、长辈、制度；在买车问题中可代表车辆与手续。"),
            ("官鬼", "主压力、责任、职位、竞争、审批、贷款与风险；具体取象需结合所问之事。"),
        ],
        [3.0, 13.6],
        aligns=[WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT],
        first_col_bold=True,
    )

    add_small_note(doc,
                   "本文为传统文化研习与自我观照之用，不提供吉凶断语，也不替代医疗、法律、财务等专业意见。")


def main():
    doc = configure_document()
    build_cover(doc)
    build_chart_section(doc)
    build_car_section(doc)
    build_closing_section(doc)
    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    main()
