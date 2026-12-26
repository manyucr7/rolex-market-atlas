"""Write six static GitHub Pages entry points with only the audited aggregate data."""
import csv
from pathlib import Path
import json
import shutil
import zipfile
from .tableau import ROOT, OUT, SOURCES, BOOK, field_type

DOCS=ROOT/'docs'
PAGES={'index':'Markets','references':'References','activity':'Dealers','condition':'Condition',
       'studio':'Watch studio','methods':'Methods'}
GH='https://github.com/manyucr7/rolex-market-atlas'
PROFILE='https://public.tableau.com/app/profile/abhimanyu.lakra/viz/Rolex-Market-Atlas/01Markets'


def render():
    assets=DOCS/'assets'
    assets.mkdir(exist_ok=True,parents=True)
    data={}
    for source in SOURCES:
        with (OUT/'Data'/f'{source}.csv').open() as f:
            data[source]=[{k:v if field_type(k)=='string' else round(float(v),9) for k,v in row.items()}
                          for row in csv.DictReader(f)]
    (assets/'data.js').write_text('window.ATLAS='+json.dumps(data,separators=(',',':'))+';\n')
    package=OUT/(BOOK+'.twbx')
    if package.exists():
        with zipfile.ZipFile(package) as z:
            if set(z.namelist())!={BOOK+'.twb',*[f'Data/{s}.hyper' for s in SOURCES]}:
                raise ValueError('Unexpected packaged data')
        release=DOCS/'Rolex-Market-Atlas.twbx'
        if not release.exists() or package.read_bytes()!=release.read_bytes():
            shutil.copyfile(package,release)
    for key,title in PAGES.items():
        links=''.join(f'<a href="{name}.html" '+('aria-current="page"' if key==name else '')+
                      f'>{label}</a>' for name,label in PAGES.items())
        html=f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Rolex Market Atlas — Abhimanyu Lakra</title>
<meta name="description" content="Explore Rolex asking prices, compare exact references and investigate condition, dealer activity and the mechanics of an original 3D watch.">
<link rel="stylesheet" href="assets/atlas.css?v=3"><link rel="icon" href="assets/mark.svg">
<script defer src="assets/data.js"></script><script defer src="assets/site.js?v={4 if key in ('index','studio') else 3}"></script>
</head><body data-page="{key}">
<a class="skip" href="#main">Skip to analysis</a>
<header><div class="wrap top"><a class="logo" href="index.html"><img width="36" height="36" src="assets/mark.svg" alt="">Market Atlas</a>
<button id="menu" aria-expanded="false" aria-controls="nav">Menu ☰</button>
<nav id="nav">{links}</nav>
<a class="out" href="{GH}">GitHub ↗</a></div></header>
<main id="main"><noscript>Enable JavaScript for interactive charts or <a href="Rolex-Market-Atlas.twbx">download the Tableau workbook</a>.</noscript></main>
<footer><div class="wrap"><div class="end"><div><b>Abhimanyu Lakra</b><p>Independent analysis of advertised Rolex prices. No affiliation with Rolex.</p></div>
<div><a href="methods.html">Sources &amp; calculations</a><a href="{PROFILE}">Tableau Public ↗</a><a href="{GH}">Source code ↗</a></div></div>
<small>Market and dealer measures adapted from <a href="https://timepiecehunter.com">Timepiece Hunter</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> &nbsp; / &nbsp; Historical summaries from <a href="https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings">Philmore Koung</a>.</small></div></footer></body></html>"""
        (DOCS/f'{key}.html').write_text(html)


if __name__=='__main__':
    render()
