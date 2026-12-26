"""Make a self-contained reading copy from an executed project notebook."""
import argparse
from base64 import b64decode
from html import escape
from pathlib import Path
import re

import nbformat
from nbconvert.filters import markdown2html
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer, SqlLexer

ROOT = Path(__file__).resolve().parents[1]
STYLE = """
*{box-sizing:border-box} body{margin:0;color:#192c33;background:#f9f8f4;font:17px/1.65 system-ui,sans-serif}
main,header>div{max-width:860px;margin:auto;padding:26px 24px} header{background:#102d31;color:#f5e8c1}
header>div{display:flex;justify-content:space-between;gap:12px;align-items:center;font-size:14px}
header a{color:inherit} a{color:#086561;text-underline-offset:3px} h1,h2{font-family:Georgia,serif;font-weight:500;line-height:1.16}
h1{font-size:clamp(34px,6vw,56px);margin:20px 0}h2{font-size:32px;margin:52px 0 18px;padding-top:20px;border-top:1px solid #d3d3c6}
main>p:first-child{color:#81551c;font-weight:bold;font-size:13px;letter-spacing:.09em}
code,pre{font:14px/1.6 ui-monospace,monospace}code{overflow-wrap:anywhere}
.anchor-link{display:none}.highlight{padding:12px 17px;border-radius:8px;overflow:auto}pre{margin:0}
details{margin:7px 0 24px;border-left:3px solid #ae8546;background:white;padding:10px 16px}
summary{cursor:pointer;font-size:14px;font-weight:600;color:#695125}details pre{white-space:pre-wrap;overflow-wrap:anywhere}
.output{overflow:auto;margin-top:9px}table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}
th,td{padding:7px 10px;border:0;border-bottom:1px solid #e5e7df;text-align:right;white-space:nowrap}th:first-child{text-align:left}
thead{background:#e6f0ed}img{max-width:100%;display:block;margin:auto}
@media print{details,table{break-inside:avoid}.highlight pre{white-space:pre-wrap}h2{break-after:avoid}}
"""


def render(phase=1):
    extra_style = ""
    if phase in (3, 4):
        from . import eda_reader
        if phase == 4:
            notebook = "04_statistical_analysis"
            heading = "Statistics &amp; hypothesis testing"
            title = "Would you add 10% for an unworn Rolex? · Watch data"
        else:
            notebook = "03_exploratory_analysis"
            heading = "Exploratory data analysis"
            title = "What changes the price comparison? · Watch data"
        extra_style = eda_reader.STYLE
    elif phase == 2:
        notebook = "02_duckdb_and_sql"
        heading = "SQL &amp; data modelling"
        title = "When does a join change the answer? · DuckDB"
    else:
        notebook = "01_audit_and_cleaning"
        heading = "Data audit &amp; cleaning"
        title = "Which asking prices can we compare? · Watch data audit"
    book = nbformat.read(ROOT / f"notebooks/{notebook}.ipynb", as_version=4)
    nbformat.validate(book)
    fmt = HtmlFormatter(style="friendly")
    parts = ['<!doctype html><html lang="en"><meta charset="utf-8">',
             '<meta name="viewport" content="width=device-width,initial-scale=1">',
             f'<title>{title}</title>',
             '<style>' + fmt.get_style_defs(".highlight") + STYLE + extra_style + '</style>',
             f'<header><div>{heading} · 10 steps <a href="#checkpoint">First checkpoint ↓</a></div></header><main>']
    if phase in (3, 4):
        parts.append(eda_reader.navigation(phase))
    for cell in book.cells:
        if cell.cell_type == "markdown":
            html = markdown2html(cell.source)
            if "<strong>Checkpoint" in html:
                html = '<div id="checkpoint">' + html + '</div>'
            if phase in (3, 4):
                html = re.sub(r'<h2 id="(\d+)[^"]*">', r'<h2 id="step\1">', html)
                html = html.replace('<table>', '<div class="grid-scroll"><table>').replace(
                    '</table>', '</table></div>')
            parts.append(html)
            continue
        if cell.execution_count is None:
            raise ValueError("Execute every cell first.")
        if phase in (3, 4):
            parts.append('<details><summary>See the code · cell ' + str(cell.execution_count) + '</summary>')
        if cell.source.startswith("%%sql\n"):
            parts.append(highlight(cell.source.removeprefix("%%sql\n"), SqlLexer(), fmt))
        else:
            parts.append(highlight(cell.source, PythonLexer(), fmt))
        if phase in (3, 4):
            parts.append('</details>')
        else:
            parts.append('<details open><summary>Result · click to hide or reveal</summary>')
        for output in cell.outputs:
            if output.output_type == "error":
                raise ValueError(output.ename)
            data = output.get("data", {})
            if "image/png" in data:
                alt = cell.metadata.get("alt", "Missing Rolex condition falls from 100% to 1.4% when fields are combined")
                if phase in (3, 4):
                    name = cell.metadata["figure"]
                    if not re.fullmatch(r"[a-z0-9_]+", name):
                        raise ValueError("Invalid chart filename")
                    figures = ROOT / "reports/figures"
                    figures.mkdir(exist_ok=True)
                    (figures / f"{name}.png").write_bytes(b64decode(data["image/png"]))
                html = f'<img alt="{escape(alt)}" src="data:image/png;base64,' + data["image/png"] + '">'
            elif "text/html" in data:
                html = re.sub(r"<style.*?</style>", "", data["text/html"], flags=re.S)
            else:
                html = "<pre>" + escape(output.get("text", data.get("text/plain", ""))) + "</pre>"
            parts.append('<div class="output">' + html + '</div>')
            if phase == 3 and "typical_pct" in html and "pooled_pct" in html:
                parts.append(eda_reader.experiment(html))
            if phase == 4 and "threshold_pct" in html and "two_sided_p" in html:
                parts.append(eda_reader.threshold_experiment(html))
        if phase not in (3, 4):
            parts.append("</details>")
    parts.append("</main></html>")
    (ROOT / f"reports/{phase:02}_lesson.html").write_text("\n".join(parts), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--phase", type=int, default=1, choices=(1, 2, 3, 4))
    render(parser.parse_args().phase)
