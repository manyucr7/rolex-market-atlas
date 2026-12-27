"""Write seven static GitHub Pages entry points with only the audited aggregate data."""
import csv
from datetime import date, datetime
from pathlib import Path
import json
import shutil
import zipfile
from .tableau import ROOT, OUT, SOURCES, BOOK, field_type

DOCS=ROOT/'docs'
PAGES={'index':'Markets','references':'Watch Library','activity':'Dealers','condition':'Condition',
       'studio':'Watch Studio','methods':'Behind the Atlas','price-lab':'Price Lab'}
GH='https://github.com/manyucr7/rolex-market-atlas'
PROFILE='https://public.tableau.com/app/profile/abhimanyu.lakra/viz/Rolex-Market-Atlas/01Markets'


def page_assets(key):
    if key == 'price-lab':
        return ('<link rel="stylesheet" href="assets/price-lab.css?v=8">'
                '<script defer src="assets/price-data.js?v=8"></script>'
                '<script defer src="assets/errors.js?v=8"></script><script defer src="assets/price-lab.js?v=8"></script>')
    if key == 'methods':
        return ('<link rel="stylesheet" href="assets/studio.css">'
                '<script defer src="assets/methods.js?v=story"></script>')
    if key == 'studio':
        scripts = ['catalog','mix','editions','models','collector','resale','studio']
        return ('<link rel="stylesheet" href="assets/studio.css?v=111">' +
                ''.join(f'<script defer src="assets/{name}.js?v=111"></script>' for name in scripts))
    version = 9
    return ('<script defer src="assets/data.js"></script>'
            + ('<script defer src="assets/dealer-coverage.js?v=9"></script>' if key == 'activity' else '')
            + ('<script defer src="assets/markets-data.js?v=8"></script>' if key in ('index','references') else '') +
            f'<script defer src="assets/site.js?v={version}"></script>')


def dealer_coverage(rows, target):
    """Keep the publisher's distinct dealer counts. A dealer can list multiple families."""
    coverage = {}
    for day in sorted({row['Snapshot'] for row in rows}):
        stamp = datetime.strptime(day, '%d %b %Y').date()
        source = ROOT / 'data/raw/timepiece' / stamp.strftime('%Y-%m') / 'sell_through_new_listings.csv'
        if not source.exists() and target.exists():
            return
        counts = {}
        with source.open() as f:
            for record in csv.DictReader(f):
                if record['snapshot_date'] != stamp.isoformat():
                    raise ValueError('Dealer dates disagree')
                counts.setdefault(record['model'], {})[record['source_set']] = int(record['sources'])
                if record['model'] == 'All models' and record['source_set'] == 'wider':
                    coverage[day] = dict(start=date.fromisoformat(record['first_seen_from']).strftime('%d %b'),
                                         end=date.fromisoformat(record['first_seen_by'][:10]).strftime('%d %b %Y'),
                                         counts=counts)
        for family in ['All models', *[r['Family'] for r in rows if r['Snapshot']==day]]:
            if not 0 < counts[family]['stricter'] <= counts[family]['wider']:
                raise ValueError('Unexpected dealer counts')
    target.write_text('window.dealerCoverage=' + json.dumps(coverage, separators=(',', ':')) + ';\n')


def render():
    assets=DOCS/'assets'
    assets.mkdir(exist_ok=True,parents=True)
    data={}
    for source in SOURCES:
        with (OUT/'Data'/f'{source}.csv').open() as f:
            data[source]=[{k:v if field_type(k)=='string' else round(float(v),9) for k,v in row.items()}
                          for row in csv.DictReader(f)]
    (assets/'data.js').write_text('window.ATLAS='+json.dumps(data,separators=(',',':'))+';\n')
    dealer_coverage(data['Dealers'], assets/'dealer-coverage.js')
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
        description = {
            'price-lab':'Explore historical Rolex asking prices, model uncertainty and weekly market forecasts.',
            'studio':'Compare watch references across five watch brands in 3D, explore their components and bands, and search historical asking prices by reference.',
            'methods':'How I compared Rolex asking prices across countries, checked for differences in watch condition and tested my estimates.',
        }.get(key,'Explore Rolex asking prices, compare exact references and investigate condition, dealer activity and the mechanics of an original 3D watch.')
        credit = ('Independent watch research by Abhimanyu Lakra. No affiliation with the featured brands.'
                  if key in ('studio','methods') else 'Independent analysis of advertised Rolex prices. No affiliation with Rolex.')
        content = (Path(__file__).with_name('methods.html').read_text() if key == 'methods'
                   else '<noscript>Enable JavaScript for interactive charts or <a href="Rolex-Market-Atlas.twbx">download the Tableau workbook</a>.</noscript>')
        if key == 'price-lab':
            content += Path(__file__).with_name('public_lab.html').read_text()
        html=f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Rolex Market Atlas — Abhimanyu Lakra</title>
<meta name="description" content="{description}">
<link rel="stylesheet" href="assets/atlas.css?v=8"><link rel="stylesheet" href="assets/insights.css?v=9"><link rel="icon" href="assets/mark.svg">
{page_assets(key)}
</head><body data-page="{key}">
<a class="skip" href="#main">Skip to analysis</a>
<header><div class="wrap top"><a class="logo" href="index.html"><img width="36" height="36" src="assets/mark.svg" alt="">Market Atlas</a>
<button id="menu" aria-expanded="false" aria-controls="nav">Menu ☰</button>
<nav id="nav">{links}</nav>
<a class="out" href="{GH}">GitHub ↗</a></div></header>
<main id="main">{content}</main>
<footer><div class="wrap"><div class="end"><div><b>Abhimanyu Lakra</b><p>{credit}</p></div>
<div><a href="methods.html">Sources &amp; calculations</a><a href="{PROFILE}">Tableau Public ↗</a><a href="{GH}">GitHub ↗</a></div></div>
<small>Market and dealer measures adapted from <a href="https://timepiecehunter.com">Timepiece Hunter</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> &nbsp; / &nbsp; Historical summaries from <a href="https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings">Philmore Koung</a>.</small>
<details class="ownership"><summary>© 2026 Abhimanyu Lakra. All rights reserved.</summary><p>I created this project as part of my independent research into the luxury watch market. Unless otherwise stated, reuse or redistribution of my original code, visualisations and written analysis requires permission. Third-party datasets, libraries and trademarks remain subject to their respective licences and ownership.</p></details></div></footer></body></html>"""
        (DOCS/f'{key}.html').write_text(html)


if __name__=='__main__':
    render()
