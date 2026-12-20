"""Build the two downloads for each worksheet: an Excel file with the worksheet's tabs, and an instructions PDF.
Both are packed into src/downloads.js, so build.py can put them inside index.html.

Run:  python3 tools/make_downloads.py     (needs node, openpyxl and playwright)
Then: python3 build.py
"""
import base64, html, json, pathlib, re, subprocess, tempfile
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter, column_index_from_string
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'downloads-build'
OUT.mkdir(exist_ok=True)
tmp = pathlib.Path(tempfile.mkdtemp()) / 'ws.json'
subprocess.run(['node', str(ROOT / 'tools' / 'dump-worksheets.js'), str(tmp)], check=True, capture_output=True)
SHEETS = json.loads(tmp.read_text())

# Steps whose formula spills into neighbouring cells (no fill-down needed)
SPILL = {('w3', 's1'), ('w3', 's2'), ('w4', 's1'), ('w4', 's5')}
INR = '[>=10000000]"₹"##\\,##\\,##\\,##0;[>=100000]"₹"##\\,##\\,##0;"₹"##,##0'
PCT = '0.0%'
HEAD = PatternFill('solid', fgColor='F2F2F2')
AIFILL = PatternFill('solid', fgColor='FCE4D6')   # orange: the AI's answer
XLFILL = PatternFill('solid', fgColor='DDEBF7')   # blue: your Excel formula
BOLD = Font(name='Calibri', size=11, bold=True)
THIN = Border(bottom=Side(style='thin', color='BFBFBF'))


def split_addr(a):
    m = re.match(r'([A-Z]+)(\d+)$', a)
    return m.group(1), int(m.group(2))


def file_base(i, w):
    return f'Worksheet {i} - {w["title"]}'


def target_cells(w):
    """{tab: {(row, col_letter): 'ai'|'xl'}} for every answer cell, filled down where the step says so."""
    cells = {}
    for s in w['steps']:
        if s['kind'] == 'pivot':
            continue
        for side in ('ai', 'xl'):
            col, r = split_addr(s[side])
            end = s.get('fill') or r
            for rr in range(r, end + 1):
                cells.setdefault(s['tab'], {})[(rr, col)] = side
    return cells


def build_xlsx(i, w):
    wb = Workbook()
    wb.remove(wb.active)
    marks = target_cells(w)
    for tab, t in w['tabs'].items():
        ws = wb.create_sheet(tab)
        data, fmt = t['data'], t['fmt']
        widths = {}
        for r, row in enumerate(data, 1):
            for c, v in enumerate(row, 1):
                if v is None or v == '':
                    continue
                cell = ws.cell(row=r, column=c, value=v)
                L = get_column_letter(c)
                if isinstance(v, (int, float)) and L in fmt:
                    cell.number_format = INR if fmt[L] == 'inr' else PCT
                widths[c] = max(widths.get(c, 0), len(str(v)) if not isinstance(v, (int, float)) else len(f'{v:,}') + 2)
        # header row, and the small AI / Excel label rows inside some tabs
        for c in range(1, max((len(r) for r in data), default=0) + 1):
            h = ws.cell(row=1, column=c)
            if h.value not in (None, ''):
                h.font = BOLD; h.fill = HEAD; h.border = THIN
                h.alignment = Alignment(wrap_text=True, vertical='center')
        for r, row in enumerate(data, 1):
            if r > 1 and any(v in ('AI', 'Excel') for v in row):
                for c, v in enumerate(row, 1):
                    if v not in (None, ''):
                        ws.cell(row=r, column=c).font = BOLD
            if r > 1 and row and isinstance(row[0], str) and row[0] and row[0].endswith(('(AI)', '(Excel)')):
                for c, v in enumerate(row, 1):
                    if v not in (None, ''):
                        ws.cell(row=r, column=c).font = BOLD; ws.cell(row=r, column=c).fill = HEAD
        for (r, L), side in marks.get(tab, {}).items():
            cell = ws[f'{L}{r}']
            cell.fill = AIFILL if side == 'ai' else XLFILL
            col_fmt = fmt.get(L)
            if col_fmt:
                cell.number_format = INR if col_fmt == 'inr' else PCT
        for c, wdt in widths.items():
            ws.column_dimensions[get_column_letter(c)].width = max(9, min(38, wdt + 2))
        ws.row_dimensions[1].height = 30
        if tab in ('Orders', 'Complaints', 'Stores'):
            ws.freeze_panes = 'A2'
    start = w['start'] if w['start'] in wb.sheetnames else ('Board' if 'Board' in wb.sheetnames else wb.sheetnames[0])
    wb.active = wb.sheetnames.index(start)
    for s in wb.worksheets:
        s.sheet_view.tabSelected = s.title == start
    path = OUT / f'{file_base(i, w)}.xlsx'
    wb.save(path)
    return path


E = html.escape


def prompt_html(p):
    txt = E(p['text'])
    for k, opts in p['blanks'].items():
        txt = txt.replace('{' + k + '}', '<span class="blank">[ ' + ' / '.join(E(o) for o in opts) + ' ]</span>')
    return txt


def rng(col, r, end):
    return f'{col}{r}' if end == r else f'{col}{r} to {col}{end}'


def where_html(w, s):
    if s['kind'] == 'pivot':
        return 'Insert a PivotTable from the <b>Orders</b> tab, on a new sheet.'
    ac, ar = split_addr(s['ai']); xc, xr = split_addr(s['xl'])
    end = s.get('fill') or ar
    xend = s.get('fill') or xr
    spill = (w['id'], s['id']) in SPILL
    out = (f'<b>{E(s["tab"])}</b> tab. Paste the AI\'s formula in <span class="cell ai">{rng(ac, ar, end)}</span> '
           f'and write your own in <span class="cell xl">{rng(xc, xr, xend)}</span>.')
    if s.get('fill') and not spill:
        out += ' Write the formula in the first cell and fill it down.'
    if spill:
        out += ' The result spills into the cells next to and below it, so keep them empty.'
    return out


CSS = '''
@page { size: A4; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: Inter, sans-serif; color: #1d2733; font-size: 9.6pt; line-height: 1.38; margin: 0; }
.cover { border-top: 5px solid #003b71; padding-top: 4mm; margin-bottom: 5mm; }
.kicker { font-size: 8pt; letter-spacing: .14em; text-transform: uppercase; color: #0a7bc2; font-weight: 600; margin-bottom: 2mm; }
h1 { font-weight: 300; font-size: 22pt; line-height: 1.08; color: #003b71; margin: 0 0 3mm; letter-spacing: -.01em; }
.dek { font-size: 10.5pt; font-weight: 300; color: #3a4a5c; margin: 0; }
.box { background: #eef4f9; padding: 3.5mm 4.5mm; margin-bottom: 5mm; break-inside: avoid; }
.lbl { font-size: 7.5pt; letter-spacing: .14em; text-transform: uppercase; color: #0a7bc2; font-weight: 600; margin-bottom: 1mm; }
.q { font-size: 12.5pt; font-weight: 600; color: #003b71; margin: 0; }
ol.how { margin: 1mm 0 0; padding-left: 5mm; } ol.how li { margin: .8mm 0; }
.key { display: inline-block; width: 9pt; height: 9pt; vertical-align: -1pt; border: .6pt solid #9aa9b8; margin-right: 2pt; }
.key.ai { background: #FCE4D6; } .key.xl { background: #DDEBF7; }
h2 { font-size: 12pt; font-weight: 600; color: #003b71; margin: 0 0 2.5mm; padding-bottom: 1.5mm; border-bottom: 1.6pt solid #003b71; }
.step { display: grid; grid-template-columns: 12mm 1fr; gap: 2mm; padding: 2.8mm 0; border-bottom: .6pt solid #c9d4df; break-inside: avoid; }
.num { font-weight: 300; font-size: 20pt; line-height: 1; color: #0a7bc2; }
.st { font-size: 11pt; font-weight: 600; color: #003b71; margin: 0 0 1mm; }
.row { margin: 1mm 0 0; }
.row b.k { display: inline-block; min-width: 18mm; color: #003b71; font-weight: 600; }
.cell { font-family: "DejaVu Sans Mono", monospace; font-size: 8.6pt; padding: 0 2pt; border: .6pt solid #9aa9b8; }
.cell.ai { background: #FCE4D6; } .cell.xl { background: #DDEBF7; }
.prompt { margin: 1.2mm 0 0; padding: 2mm 3mm; border-left: 2.4pt solid #e0a77a; background: #fdf6f1; }
.blank { font-weight: 600; color: #8a4b1a; }
.dec { margin-top: 6mm; break-inside: avoid; }
.opt { display: flex; gap: 3mm; align-items: flex-start; margin: 2mm 0; }
.tick { flex: none; width: 10pt; height: 10pt; border: .9pt solid #003b71; margin-top: 2pt; }
.note { color: #4b5b6c; font-size: 8.6pt; margin-top: 3mm; }
'''

FOOT = '''<div style="width:100%;font-family:Inter,sans-serif;font-size:7pt;color:#5b6b7c;padding:0 14mm;display:flex;justify-content:space-between;">
<span>Excel for Decisions | Worksheet {n}: {t}</span><span class="pageNumber"></span></div>'''


def build_pdf(i, w, page):
    xlsx_name = f'{file_base(i, w)}.xlsx'
    steps = []
    for k, s in enumerate(w['steps'], 1):
        rows = [f'<div class="row"><b class="k">Task</b>{E(s["task"])}</div>',
                f'<div class="row"><b class="k">Where</b>{where_html(w, s)}</div>']
        if s['prompt']:
            rows.append(f'<div class="row"><b class="k">AI prompt</b>Choose one option in each bracket, then ask the AI:</div>'
                        f'<div class="prompt">{prompt_html(s["prompt"])}</div>')
        steps.append(f'<div class="step"><div class="num">{k}</div><div><p class="st">{E(s["title"])}</p>{"".join(rows)}</div></div>')
    opts = ''.join(f'<div class="opt"><div class="tick"></div><div>{E(o)}</div></div>' for o in w['decision']['options'])
    has_pivot = any(s['kind'] == 'pivot' for s in w['steps'])
    how = [
        f'Open <b>{E(xlsx_name)}</b>. It has the same tabs as the online worksheet.',
        'For each step, complete the AI prompt by choosing one option in each bracket. Ask ChatGPT, Claude or Copilot, and paste the formula it gives into the <span class="key ai"></span>orange cells.',
        'Write your own formula in the <span class="key xl"></span>blue cells to check the AI\'s answer. If the two disagree, work out which one is right before you move on.',
        'When every step is done, answer the business question using the numbers you checked.',
    ]
    if has_pivot:
        how[1] = 'For the pivot steps, insert a PivotTable from the Orders tab and set its rows, columns, values and filters as the task says. ' \
                 'You can first ask the AI which settings to use, with the prompt given.'
        how[2] = 'For the formula step, paste the AI\'s formula into the <span class="key ai"></span>orange cells and write your own in the <span class="key xl"></span>blue cells, then compare them.'
    body = f'''<div class="cover"><div class="kicker">Excel for Decisions</div><h1>Worksheet {i}: {E(w["title"])}</h1>
<p class="dek">{E(w["problem"])}</p></div>
<div class="box"><div class="lbl">The business question</div><p class="q">{E(w["decision"]["q"])}</p></div>
<div class="box"><div class="lbl">How to work</div><ol class="how">{"".join(f"<li>{x}</li>" for x in how)}</ol></div>
<h2>Steps</h2>{"".join(steps)}
<div class="dec"><h2>Make the call</h2><p class="q" style="font-size:11pt">{E(w["decision"]["q"])}</p>{opts}
<p class="note">Choose one, and be ready to say which of your checked numbers supports it.</p></div>'''
    doc = f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>'
    (OUT / f'{file_base(i, w)}.html').write_text(doc, encoding='utf-8')
    page.set_content(doc)
    page.wait_for_timeout(200)
    path = OUT / f'{file_base(i, w)} - Instructions.pdf'
    page.pdf(path=str(path), format='A4', print_background=True, display_header_footer=True,
             header_template='<div></div>', footer_template=FOOT.format(n=i, t=E(w['title'])),
             margin={'top': '14mm', 'bottom': '16mm', 'left': '14mm', 'right': '14mm'})
    return path


def main():
    pack = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page()
        for i, w in enumerate(SHEETS, 1):
            x = build_xlsx(i, w)
            d = build_pdf(i, w, page)
            pack[w['id']] = {
                'xlsx': {'name': x.name, 'b64': base64.b64encode(x.read_bytes()).decode()},
                'pdf': {'name': d.name, 'b64': base64.b64encode(d.read_bytes()).decode()},
            }
            print(f'{w["id"]}: {x.name} ({x.stat().st_size // 1024} KB), {d.name} ({d.stat().st_size // 1024} KB)')
        b.close()
    js = '// Generated by tools/make_downloads.py. Do not edit by hand.\nconst DL = ' + json.dumps(pack) + ';\n' \
         "if (typeof module !== 'undefined') module.exports = DL;\n"
    (ROOT / 'src' / 'downloads.js').write_text(js, encoding='utf-8')
    print('Wrote src/downloads.js,', len(js) // 1024, 'KB')


if __name__ == '__main__':
    main()
