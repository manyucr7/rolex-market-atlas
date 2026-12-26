"""Reading aids for the self-contained analysis lessons. No server or external assets."""
from html import escape
from html.parser import HTMLParser

STYLE = """
body{background:#fbfaf7;color:#162f38}main{max-width:920px;padding-bottom:60px}
main>p{margin:1.05em 0}main>h2{scroll-margin-top:70px;margin-top:62px;border-color:#a5b8b6}
main>p:has(>strong:first-child){line-height:1.63}
main>p strong{color:#0b5e56}
blockquote{margin:24px 0;border-left:4px solid #a06922;padding:6px 24px;background:#f5eddf}
h3{margin-top:34px}
details{padding:10px 16px;border-color:#adcac6;background:#eff5f3}
details summary{color:#1d524e}details .highlight{margin-top:12px}
.output{background:white;border:1px solid #e1e8e6;border-radius:8px;padding:10px;margin:14px 0}
.output pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}
.output:has(img){padding:16px 12px}.output img{width:100%;height:auto}
nav{display:flex;align-items:center;justify-content:center;gap:6px;position:sticky;top:0;
z-index:2;background:#fbfaf7;border-bottom:1px solid #dde5e2;padding:7px 0}
nav a{display:inline-block;text-decoration:none;min-width:32px;text-align:center;padding:4px 6px;
font-size:14px;font-weight:bold;border-radius:4px}nav a:hover,nav a:focus{color:white;background:#10655e}
nav span{font-size:14px;color:#506675}
.grid-scroll{overflow:auto;margin:12px 0} .grid-scroll th,.grid-scroll td{white-space:normal;text-align:left;min-width:116px}
fieldset{margin:24px 0;padding:16px;background:white;border-radius:8px;border:1px solid #c3d2cf}
legend{font-weight:600;color:#0d534b}fieldset label{font-size:14px;margin-right:15px;display:inline-block;
padding:8px 0;cursor:pointer}fieldset input{accent-color:#006b63}fieldset section{display:none}
fieldset section p{font-size:14px;color:#405761}
.range{display:grid;grid-template-columns:minmax(100px,155px) 1fr 62px;align-items:center;
gap:10px;font-size:14px;padding:6px 0;font-variant-numeric:tabular-nums}
.range b{display:block;height:14px;background:#00766d}.range .pool{background:#a35b13}
.range strong{text-align:right}
@media(max-width:600px){main{padding:18px 14px}nav{gap:0}nav a{min-width:0;flex:1;padding:7px 1px}
nav span{display:none}.range{grid-template-columns:92px 1fr 57px;gap:6px}
.output:has(img){padding:0}.output img{min-width:580px}header>div{font-size:12px;padding:16px}
fieldset{padding:10px}h2{font-size:27px}body{font-size:16px}}
@media print{nav,fieldset{display:none}.output{break-inside:avoid}.output img{min-width:0}}
"""

def navigation(phase=3):
    labels = ["Evidence", "Coverage", "Histogram", "Spread", "Condition", "Sensitivity",
              "Countries", "Correlation", "Weekly change", "Briefing"]
    if phase == 4:
        labels = ["Units", "Estimate", "Sign test", "Threshold", "Bootstrap", "Pepsi",
                  "Country pairs", "Regression", "Validation", "Decision"]
    links = [f'<a href="#step{i}" title="{label}" aria-label="Step {i} · {label}">{i:02}</a>'
             for i, label in enumerate(labels, 1)]
    return '<nav aria-label="Lesson steps"><span>Jump to step</span>' + ''.join(links) + '</nav>'


class _Cells(HTMLParser):
    """Extract the executed sensitivity table without recomputing the experiment."""
    def __init__(self):
        super().__init__()
        self.rows = []
        self.reading = False

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.rows.append([])
        if tag in ("td", "th"):
            self.reading = True

    def handle_endtag(self, tag):
        if tag in ("td", "th"):
            self.reading = False

    def handle_data(self, data):
        if self.reading:
            self.rows[-1].append(data.strip())


def experiment(html):
    parser = _Cells()
    parser.feed(html)
    if parser.rows[0][-5:] != ["minimum", "codes", "rows", "pooled_pct", "typical_pct"]:
        raise ValueError("The sensitivity table changed. Check the interactive example.")
    switches, panels = [], []
    for i, (label, minimum, codes, count, pooled, typical) in enumerate(parser.rows[1:]):
        ident = f"scenario{i}"
        checked = " checked" if i == 1 else ""
        name = f"{minimum} per group" if not label.startswith("Collapse") else "20, collapse repeats"
        switches.append(f'<input type="radio" id="{ident}" name="rule"{checked}> '
                        f'<label for="{ident}">{escape(name)}</label>')
        bars = []
        for metric, val, cls in [("Pooled records", pooled, "pool"), ("Typical code", typical, "pair")]:
            value = float(val)
            if not 0 <= value <= 25:
                raise ValueError("Adjust the 0–25% scale for new observations.")
            bars.append(f'<div class="range"><span>{metric}</span><div>'
                        f'<b class="{cls}" style="width:{value * 4}%"></b></div>'
                        f'<strong>{value:.2f}%</strong></div>')
        panels.append(f'<style>#{ident}:checked ~ .{ident}{{display:block}}</style>'
                      f'<section class="{ident}"><p>{int(codes)} eligible codes · {int(count):,} records'
                      ' · common scale from 0 to 25%</p>' + ''.join(bars) + '</section>')
    return ('<fieldset><legend>Explore the minimum sample rule</legend>' +
            ''.join(switches + panels) + '</fieldset>')


def threshold_experiment(html):
    """Use the executed sign tests directly so the exercise works offline."""
    parser = _Cells()
    parser.feed(html)
    if parser.rows[0][-4:] != ["above", "below", "ties", "two_sided_p"]:
        raise ValueError("Check the sign test table before rendering.")
    switches, panels = [], []
    for row in parser.rows[2:]:
        t, above, below, ties = map(int, row[:4])
        p = float(row[4])
        ident = f"threshold{t}"
        checked = " checked" if t == 10 else ""
        switches.append(f'<input type="radio" name="threshold" id="{ident}"{checked}>'
                        f'<label for="{ident}">{t}%</label>')
        n = above + below
        direction = "above" if above > below else "below"
        verdict = (f"The counts favour gaps {direction} {t}% under the independent sign model."
                   if p < .05 else "The imbalance is compatible with equal odds at the 5% level.")
        bars = "".join(f'<div class="range"><span>{label} {t}%</span><div>'
                       f'<b class="{cls}" style="width:{count/n*100:.3f}%"></b></div>'
                       f'<strong>{count}/{n}</strong></div>'
                       for label, count, cls in [("Above", above, "pair"), ("Below", below, "pool")])
        panels.append(f'<style>#{ident}:checked ~ .{ident}{{display:block}}</style>'
                      f'<section class="{ident}">{bars}<p>Two-sided p = {p:.4g} · {ties} ties excluded. '
                      f'{verdict}</p></section>')
    return ('<fieldset><legend>Change the gap in the hypothesis</legend>' +
            ''.join(switches + panels) + '</fieldset>')
