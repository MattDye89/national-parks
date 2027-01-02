"""Writes the list of files that are kept on the device into sw.js.  Run it after adding, renaming or removing a file:  python v3/tools/list.py"""
import json, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent
find = lambda *g: sorted(str(p.relative_to(R)).replace('\\', '/') for x in g for p in R.glob(x) if p.is_file())
core = ['./', 'index.html', 'manifest.json'] + find('css/*.css', 'js/**/*.js', 'data/*.js', 'fonts/*.woff2', 'icons/*.png', 'map/*.json', 'map/glyphs/**/*.pbf')
still = find('map/*.webp', 'map/relief/**/*.webp', 'photos/s/*.webp')
s = (R / 'sw.js').read_text()
s = re.sub(r'const CORE=.*', lambda m: 'const CORE=' + json.dumps(core, separators=(',', ':')) + ';', s)
s = re.sub(r'const STILL=.*', lambda m: 'const STILL=' + json.dumps(still, separators=(',', ':')) + ';', s)
(R / 'sw.js').write_text(s)
print(len(core), 'core files,', len(still), 'pictures')
