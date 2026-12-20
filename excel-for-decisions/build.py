"""Build the single-file page (index.html) from the sources in src/.
Run:  python3 build.py
"""
import re, pathlib
root = pathlib.Path(__file__).parent
src = root / 'src'
page = (src / 'shell.html').read_text(encoding='utf-8')
strip = lambda t: re.sub(r"^if \(typeof module.*$", "", t, flags=re.M)
for marker, name in [('ENGINE', 'engine.js'), ('WORKSHEETS', 'worksheets.js'), ('FUNCTIONS', 'functions.js'), ('DOWNLOADS', 'downloads.js'), ('UI', 'ui.js')]:
    page = page.replace('/*%s*/' % marker, strip((src / name).read_text(encoding='utf-8')))
(root / 'index.html').write_text(page, encoding='utf-8')
print('Wrote index.html,', len(page), 'characters')
