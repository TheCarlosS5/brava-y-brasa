"""Generador reproducible de los 9 documentos Word SENA ADSO y el SRS consolidado."""
import re
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

ROOT = Path(__file__).resolve().parent.parent
MD_DIR = ROOT / "docs" / "markdown"
WORD_DIR = ROOT / "docs" / "documentos-word"
SRS_DIR = ROOT / "docs" / "srs"
WORD_DIR.mkdir(parents=True, exist_ok=True)
SRS_DIR.mkdir(parents=True, exist_ok=True)

DOCS_MAP = [
    ("01-ESPECIFICACION-Y-REQUISITOS.md", "01-Especificacion-y-Requisitos.docx", "01. Especificación de Requisitos (SRS)"),
    ("02-HISTORIAS-DE-USUARIO-Y-SCRUM.md", "02-Historias-de-Usuario-Scrum-y-Rubrica.docx", "02. Historias de Usuario, Scrum y Casos de Uso"),
    ("03-ARQUITECTURA-BD-Y-UML.md", "03-Arquitectura-BD-MER-y-UML.docx", "03. Arquitectura, Base de Datos y UML"),
    ("04-DISENO-API-REST.md", "04-Diseno-API-REST-y-SSE.docx", "04. Diseño de API RESTful y Canal SSE"),
    ("05-PLAN-DE-PRUEBAS-Y-CALIDAD.md", "05-Plan-de-Pruebas-y-Calidad.docx", "05. Plan de Pruebas y Matriz de Trazabilidad"),
    ("06-USO-DE-IA-PROMPTS-Y-SUSTENTACION.md", "06-Uso-de-IA-Prompts-y-Sustentacion.docx", "06. Uso de IA, Prompts y Sustentación"),
    ("07-DESPLIEGUE-Y-USABILIDAD.md", "07-Despliegue-Usabilidad-y-Evidencias.docx", "07. Despliegue, Usabilidad y Evidencias"),
    ("08-RIESGOS-COSTOS-LICENCIAMIENTO.md", "08-Riesgos-Costos-y-Licenciamiento.docx", "08. Riesgos, Costos, Licenciamiento y Conclusiones"),
    ("09-MANUAL-DE-USUARIO.md", "09-Manual-de-Usuario.docx", "09. Manual de Usuario por Rol"),
]

COLOR_DARK = RGBColor(0x0F, 0x17, 0x2A)
COLOR_ACCENT = RGBColor(0xD9, 0x6B, 0x27)
COLOR_MUTED = RGBColor(0x47, 0x55, 0x69)

INLINE_RE = re.compile(r"(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))")


def set_cell_bg(cell, hex_color: str):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def set_table_borders(table):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        '<w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        "</w:tblBorders>"
    )
    tblPr.append(borders)


def add_inline_runs(p, text: str, base_bold: bool = False, base_color: RGBColor | None = None):
    text = text.replace("<br/>", "\n").replace("<br>", "\n")
    pos = 0
    for m in INLINE_RE.finditer(text):
        if m.start() > pos:
            r = p.add_run(text[pos:m.start()])
            r.bold = base_bold
            if base_color:
                r.font.color.rgb = base_color
        tok = m.group(0)
        if tok.startswith("`") and tok.endswith("`"):
            r = p.add_run(tok[1:-1])
            r.font.name = "Consolas"
            r.font.size = Pt(9.5)
            r.bold = base_bold
            r.font.color.rgb = base_color or RGBColor(0x9A, 0x34, 0x12)
        elif tok.startswith("**") and tok.endswith("**"):
            inner = tok[2:-2].replace("`", "")
            r = p.add_run(inner)
            r.bold = True
            if base_color:
                r.font.color.rgb = base_color
        elif tok.startswith("*") and tok.endswith("*"):
            inner = tok[1:-1].replace("`", "")
            r = p.add_run(inner)
            r.italic = True
            r.bold = base_bold
            if base_color:
                r.font.color.rgb = base_color
        elif tok.startswith("["):
            link_text = tok[1:tok.index("]")]
            r = p.add_run(link_text)
            r.bold = base_bold
            r.font.color.rgb = base_color or RGBColor(0x25, 0x63, 0xEB)
        pos = m.end()
    if pos < len(text):
        rem = text[pos:].replace("`", "").replace("**", "")
        r = p.add_run(rem)
        r.bold = base_bold
        if base_color:
            r.font.color.rgb = base_color


def configure_doc(title: str) -> Document:
    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = Inches(0.8)
    sec.bottom_margin = Inches(0.8)
    sec.left_margin = Inches(0.8)
    sec.right_margin = Inches(0.8)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = COLOR_DARK

    hdr = sec.header.paragraphs[0]
    hdr.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    rh = hdr.add_run(f"Brava & Brasa v2.0 — {title}")
    rh.font.size = Pt(8.5)
    rh.font.color.rgb = COLOR_MUTED

    ftr = sec.footer.paragraphs[0]
    ftr.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rf = ftr.add_run("Carlos Stiven Gutiérrez Ramírez (@TheCarlosS5) · ADSO SENA Ficha 3407799 · Diciembre de 2026")
    rf.font.size = Pt(8.5)
    rf.font.color.rgb = COLOR_MUTED
    return doc


def add_cover(doc: Document, title: str):
    p0 = doc.add_paragraph()
    p0.paragraph_format.space_before = Pt(36)
    r0 = p0.add_run("SERVICIO NACIONAL DE APRENDIZAJE — SENA\nTECNOLOGÍA EN ANÁLISIS Y DESARROLLO DE SOFTWARE (ADSO)")
    r0.bold = True
    r0.font.size = Pt(11)
    r0.font.color.rgb = COLOR_MUTED

    p1 = doc.add_paragraph()
    p1.paragraph_format.space_before = Pt(24)
    r1 = p1.add_run("BRAVA & BRASA (v2.0)")
    r1.bold = True
    r1.font.size = Pt(26)
    r1.font.color.rgb = COLOR_ACCENT

    p2 = doc.add_paragraph()
    p2.paragraph_format.space_before = Pt(6)
    r2 = p2.add_run(title)
    r2.bold = True
    r2.font.size = Pt(18)
    r2.font.color.rgb = COLOR_DARK

    tbl = doc.add_table(rows=5, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)
    meta = [
        ("Autor / Aprendiz", "Carlos Stiven Gutiérrez Ramírez (@TheCarlosS5)"),
        ("Programa", "Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA"),
        ("Ficha", "3407799"),
        ("Fecha", "Diciembre de 2026 (2026-12)"),
        ("Repositorio GitHub", "https://github.com/TheCarlosS5/brava-y-brasa"),
    ]
    for idx, (k, v) in enumerate(meta):
        c0, c1 = tbl.rows[idx].cells
        set_cell_bg(c0, "1E293B")
        set_cell_bg(c1, "F8FAFC")
        p_k = c0.paragraphs[0]
        rk = p_k.add_run(k)
        rk.bold = True
        rk.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        c1.paragraphs[0].add_run(v)
    doc.add_page_break()


def add_code_block(doc: Document, lines: list[str]):
    tbl = doc.add_table(rows=1, cols=1)
    set_table_borders(tbl)
    cell = tbl.rows[0].cells[0]
    set_cell_bg(cell, "F1F5F9")
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    clean_text = "\n".join(lines).replace("`", "")
    r = p.add_run(clean_text)
    r.font.name = "Consolas"
    r.font.size = Pt(9)
    r.font.color.rgb = COLOR_DARK


def add_md_table(doc: Document, rows: list[list[str]]):
    if len(rows) < 2:
        return
    headers = rows[0]
    data_rows = [r for r in rows[2:] if len(r) == len(headers)]
    tbl = doc.add_table(rows=1 + len(data_rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)

    for j, h in enumerate(headers):
        cell = tbl.rows[0].cells[j]
        set_cell_bg(cell, "1E293B")
        p = cell.paragraphs[0]
        add_inline_runs(p, h.strip(), base_bold=True, base_color=RGBColor(0xFF, 0xFF, 0xFF))

    for i, row in enumerate(data_rows):
        bg = "FFFFFF" if i % 2 == 0 else "F8FAFC"
        for j, val in enumerate(row):
            cell = tbl.rows[i + 1].cells[j]
            set_cell_bg(cell, bg)
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            add_inline_runs(p, val.strip())

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)


def append_markdown(doc: Document, md_path: Path):
    lines = md_path.read_text(encoding="utf-8").splitlines()
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if stripped.startswith("```"):
            code_lines = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            add_code_block(doc, code_lines)
            i += 1
            continue

        if stripped.startswith("|") and stripped.endswith("|"):
            tbl_rows = []
            while i < len(lines) and lines[i].strip().startswith("|") and lines[i].strip().endswith("|"):
                parts = [c.strip() for c in lines[i].strip()[1:-1].split("|")]
                tbl_rows.append(parts)
                i += 1
            add_md_table(doc, tbl_rows)
            continue

        if stripped.startswith("![") and "](" in stripped and stripped.endswith(")"):
            alt = stripped[2:stripped.index("]")]
            rel = stripped[stripped.index("](") + 2:-1]
            img_path = (md_path.parent / rel).resolve()
            if img_path.exists():
                p = doc.add_paragraph()
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p.add_run().add_picture(str(img_path), width=Inches(6.2))
                cap = doc.add_paragraph()
                cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                rc = cap.add_run(f"Figura: {alt}")
                rc.italic = True
                rc.font.size = Pt(9)
                rc.font.color.rgb = COLOR_MUTED
            else:
                print(f"[WARN] Imagen no encontrada: {img_path}")
            i += 1
            continue

        if stripped == "---":
            i += 1
            continue

        m_head = re.match(r"^(#{1,4})\s+(.*)$", stripped)
        if m_head:
            lvl = len(m_head.group(1))
            txt = m_head.group(2).strip()
            p = doc.add_heading(level=min(lvl, 4))
            p.paragraph_format.space_before = Pt(10 if lvl > 1 else 14)
            p.paragraph_format.space_after = Pt(4)
            add_inline_runs(p, txt, base_bold=True, base_color=COLOR_ACCENT if lvl == 1 else COLOR_DARK)
            i += 1
            continue

        m_ul = re.match(r"^[-*]\s+(.*)$", stripped)
        if m_ul:
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.space_after = Pt(2)
            add_inline_runs(p, m_ul.group(1))
            i += 1
            continue

        m_ol = re.match(r"^(\d+)\.\s+(.*)$", stripped)
        if m_ol:
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            p.paragraph_format.space_after = Pt(2)
            r_num = p.add_run(f"{m_ol.group(1)}. ")
            r_num.bold = True
            add_inline_runs(p, m_ol.group(2))
            i += 1
            continue

        if stripped:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            add_inline_runs(p, stripped)

        i += 1


def self_check_docx(path: Path):
    doc = Document(str(path))
    texts = [p.text for p in doc.paragraphs]
    for tbl in doc.tables:
        for row in tbl.rows:
            for cell in row.cells:
                texts.append(cell.text)
    full = "\n".join(texts)
    assert "`" not in full, f"Backtick crudo detectado en {path.name}"
    assert "**" not in full, f"Astersicos '**' crudos detectados en {path.name}"
    assert "[COMPLETAR" not in full.upper(), f"Placeholder [COMPLETAR detectado en {path.name}"
    assert "Motta" not in full, f"Cadena prohibida 'Motta' detectada en {path.name}"
    assert "Instructor:" not in full, f"Cadena prohibida 'Instructor:' detectada en {path.name}"


def main():
    srs_doc = configure_doc("SRS Completo Consolidado")
    add_cover(srs_doc, "Especificación Completa del Sistema (SRS Consolidado v2.0)")

    for md_name, docx_name, title in DOCS_MAP:
        md_path = MD_DIR / md_name
        doc = configure_doc(title)
        add_cover(doc, title)
        append_markdown(doc, md_path)
        out_path = WORD_DIR / docx_name
        doc.save(out_path)
        self_check_docx(out_path)
        print("OK:", out_path)

        append_markdown(srs_doc, md_path)
        srs_doc.add_page_break()

    srs_path = SRS_DIR / "SRS-Completo-Brava-y-Brasa.docx"
    srs_doc.save(srs_path)
    self_check_docx(srs_path)
    print("OK:", srs_path)


if __name__ == "__main__":
    main()
