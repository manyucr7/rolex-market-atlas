"""Render an offline teaching copy with an interactive, data-driven example."""
from html import escape
import re

from nbconvert.filters import markdown2html
import pandas as pd
from .tableau import OUT, TEAL, GOLD, INK

STYLE = """
*{box-sizing:border-box}body{background:#f5f4ee;color:#142f35;font:17px/1.62 system-ui,sans-serif;margin:0}
main{max-width:1020px;margin:auto;padding:24px 30px 90px}header{background:#142f35;color:#f0cf91;
letter-spacing:.13em;font:bold 12px system-ui;padding:22px 5%}h1,h2,h3{line-height:1.18;font-family:Georgia,serif;font-weight:500}
h1{font-size:clamp(36px,5vw,56px);margin-bottom:24px}h2{font-size:32px;margin:52px 0 20px;
border-top:1px solid #adbcb4;padding-top:24px;scroll-margin-top:49px}h3{font-size:25px}
a,strong{color:#006960}a{text-underline-offset:3px}a.anchor-link{display:none}
p,li{max-width:86ch}li{margin:8px 0}table{font-size:15px;border-collapse:collapse;width:100%;
background:white}th,td{padding:12px;border-bottom:1px solid #d8e4e0;text-align:left;vertical-align:top}
th{background:#e2ece8}pre{color:#effbf7;background:#142f35;padding:20px;border-radius:6px;font-size:15px;overflow:auto}
nav{position:sticky;top:0;background:#f5f4ee;border-bottom:1px solid #adbcb4;padding:10px 0;display:flex;
justify-content:space-evenly;font-size:15px;z-index:2}nav a{font-weight:bold;text-decoration:none}
nav a:hover{text-decoration:underline}.scroll{overflow:auto}.lab{background:#fff;padding:18px;margin:18px 0;border-top:4px solid #08776e}
.lab input{accent-color:#08776e}.lab label{display:inline-block;font-size:15px;cursor:pointer;padding:5px 9px}
.lab h3{margin:0 0 6px}.lab svg{width:100%;min-width:730px;display:block}
.lab .nov,.lab .dec{display:none}#nov:checked~.nov,#dec:checked~.dec{display:block}
#gmt:checked~.scroll .other{opacity:.17}#gmt:checked~.scroll .match{stroke:#162e34;stroke-width:1.5}
.lab p{margin:4px 0;color:#465954;font-size:14px}
@media(max-width:600px){main{padding:18px 14px}body{font-size:16px}h2{font-size:27px}td,th{min-width:125px}}
@media print{nav{display:none}table,pre,.lab{break-inside:avoid}}
"""


def demonstration(df):
    parts=['<section class="lab"><h3>Try the two interactions</h3>',
           '<input type="radio" name="date" id="dec" checked><label for="dec">13 Dec 2026</label>',
           '<input type="radio" name="date" id="nov"><label for="nov">10 Nov 2026</label>',
           '<input type="checkbox" id="gmt"><label for="gmt">Highlight GMT-Master II</label>',
           '<p>Hong Kong vs US  ·  This practice chart uses the same aggregate data as Tableau. Hover a dot for details.</p>']
    for date,kind in [('13 Dec 2026','dec'),('10 Nov 2026','nov')]:
        g=df[(df.Snapshot==date)&(df.Market=='Hong Kong')]
        r=g.iloc[0]
        parts.append(f'<div class="scroll {kind}"><svg viewBox="0 0 920 458" role="img" aria-label="{date}, {len(g)} codes, typical gap {r.TypicalGap:.2%}">')

        def label(x,y,text,size=12,colour=INK,align='start',bold=400):
            parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{colour}" text-anchor="{align}" font-weight="{bold}">{escape(text)}</text>')

        for i,(title,value) in enumerate([('ALL AVAILABLE',f'{r.AllGap:+.2%}'),('MATCHED BASKETS',f'{r.MatchedGap:+.2%}'),
                                            ('TYPICAL GAP',f'{r.TypicalGap:+.2%}'),('LOWER LOCALLY',f'{r.Cheaper} of {len(g)}')]):
            x=6+230*i
            parts.append(f'<rect x="{x}" y="15" width="217" height="76" fill="#eff5f3"/>')
            label(x+12,38,title,11,INK,'start',600)
            label(x+12,73,value,25,TEAL if i==2 else INK,'start',700)
        label(6,124,'Reference gap vs US',16,INK,'start',700)
        label(495,124,'Median by family',16,INK,'start',700)
        xmin,xmax=58,459
        ceiling=max(80000,int(g.USUSD.max()/20000+1)*20000)
        low=min(-40,int(g.Gap.min()*10-1)*10)
        high=max(10,int(g.Gap.max()*10+1)*10)
        def ypos(p):
            return 146+(high-p)/(high-low)*260
        for p in range(low,high+1,10):
            y=ypos(p)
            parts.append(f'<path d="M{xmin} {y} H{xmax}" stroke="{"#697c78" if p==0 else "#e2e9e6"}"/>')
            label(50,y+4,f'{p}%',11,INK,'end')
        for price in range(0,ceiling+1,20000):
            label(xmin+price/ceiling*(xmax-xmin),427,f'${price//1000}k',11,INK,'middle')
        label(254,450,'US median asking price',12,INK,'middle')
        for row in g.itertuples():
            cls='match' if row.Family=='GMT-Master II' else 'other'
            title=escape(f'{row.Family} · {row.Code} · HK USD {row.LocalUSD:,.0f} vs US USD {row.USUSD:,.0f} · {row.Gap:.2%}')
            parts.append(f'<circle class="{cls}" cx="{xmin+row.USUSD/ceiling*(xmax-xmin):.1f}" cy="{ypos(row.Gap*100):.1f}" r="5.6" fill="{TEAL if row.Gap<0 else GOLD}" fill-opacity=".82"><title>{title}</title></circle>')
        families=g.groupby('Family').Gap.median().sort_values()
        width=188/(max(0,families.max())-min(0,families.min()))
        origin=842-max(0,families.max())*width
        for j,(family,val) in enumerate(families.items()):
            cls='match' if family=='GMT-Master II' else 'other'
            y=144+j*292/len(families)
            label(495,y+11,family,12)
            parts.append(f'<rect x="{origin+min(0,val)*width:.2f}" y="{y:.2f}" width="{abs(val)*width:.2f}" height="14" class="{cls}" fill="{TEAL if val<0 else GOLD}"/>')
            label(913,y+11,f'{val:+.2%}',11,INK,'end')
        parts.append('</svg></div>')
    return ''.join(parts)+'</section>'


def render():
    text=(OUT/'README.md').read_text()
    before,after=text.split('<!-- DEMO -->')
    demo=demonstration(pd.read_csv(OUT/'Data/Pairs.csv'))
    body=markdown2html(before)+demo+markdown2html(after)
    body=re.sub(r'<h2 id="(\d+)[^"]*">',r'<h2 id="step\1">',body)
    body=body.replace('<table>', '<div class="scroll"><table>').replace('</table>', '</table></div>')
    links=''.join(f'<a href="#step{i}" aria-label="Step {i}">{i:02}</a>' for i in range(1,11))
    html=('''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Build the Rolex Market Atlas · Tableau Public</title><style>'''+STYLE+
          '</style><header>WATCH MARKET ANALYTICS &nbsp; / &nbsp; FIELD NOTES 05</header><main><nav>'+
          links+'</nav>'+body+'</main></html>')
    (OUT.parent/'reports/05_lesson.html').write_text(html,encoding='utf-8')


if __name__=='__main__':
    render()
