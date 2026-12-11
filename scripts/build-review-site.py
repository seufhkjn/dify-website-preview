"""Package the current design preview without local/reference documents."""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()
pages = [ROOT / name for name in ('home.html', 'dify-cloud.html', 'dify-enterprise.html')]
pages += sorted(ROOT.glob('solutions*.html'))
files = pages + sorted(ROOT.glob('*.css')) + sorted(ROOT.glob('*.js'))
for source in files:
    if not source.is_file() or source.is_symlink():
        raise RuntimeError(f'Invalid preview file: {source.name}')
    shutil.copy2(source, OUT / source.name)
for source in (ROOT / 'assets').rglob('*'):
    relative = source.relative_to(ROOT)
    if 'home-reference' in relative.parts or not source.is_file():
        continue
    if source.is_symlink():
        raise RuntimeError(f'Symlink not allowed: {relative}')
    destination = OUT / relative
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, destination)
(OUT / 'index.html').write_text(
    '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1">'
    '<meta http-equiv="refresh" content="0;url=home.html">'
    '<title>Dify Website Preview</title></head>'
    '<body><a href="home.html">Open Dify website preview</a></body></html>\n'
)
(OUT / '.nojekyll').touch()
print(f'Prepared {len(pages)} pages in {OUT}')
