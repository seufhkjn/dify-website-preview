"""Package the current design preview without local/reference documents."""
from pathlib import Path
import shutil
import re
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()
pages = [ROOT / name for name in ('home.html', 'dify-cloud.html', 'dify-enterprise.html',
                                  'knowledge-pipeline.html', 'workflow-studio.html', 'dify-education.html', 'partner.html', 'about-us.html',
                                  'pricing.html', 'pricing-dify-cloud.html', 'pricing-dify-enterprise.html')]
pages += sorted(ROOT.glob('solutions*.html'))
pages += [ROOT / name for name in (
    'brand-guidelines.html', 'brand-usage-terms.html', 'terms-of-service.html',
    'privacy-policy.html', 'cookie-policy.html', 'affiliate-program-agreement.html',
    'marketplace-agreement.html', 'end-user-license-agreement.html', 'data-protection-agreement.html',
)]
files = pages + sorted(ROOT.glob('*.css')) + sorted(ROOT.glob('*.js'))
for source in files:
    if not source.is_file() or source.is_symlink():
        raise RuntimeError(f'Invalid preview file: {source.name}')
    shutil.copy2(source, OUT / source.name)
# Menu states and language icons are selected by template literals at runtime.
referenced_assets = set((ROOT / 'assets/navigation').glob('*.svg'))
for source in files:
    for url in re.findall(r'assets/[^\s\"\x27<>\)]+', source.read_text()):
        asset = ROOT / unquote(urlsplit(url.rstrip(',')).path)
        if asset.is_file() and (ROOT / 'assets') in asset.resolve().parents:
            referenced_assets.add(asset)
for source in sorted(referenced_assets):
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
