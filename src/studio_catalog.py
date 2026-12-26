"""Build the five-brand Studio catalogue from the historical listing archive."""
import json

import duckdb

from .database import DB, ROOT

FEATURED = {
    "Rolex": "126710BLRO",
    "Omega": "310.30.42.50.01.002",
    "Tudor": "79030B",
    "Audemars Piguet": "15500ST.OO.1220ST.01",
    "Patek Philippe": "5711/1A-010",
}


def build():
    with duckdb.connect(str(DB), read_only=True) as db:
        rows = db.execute("""
            SELECT brand, reference, mode(reported_model ORDER BY reported_model),
                   count(*) AS n,
                   CASE WHEN count(*) >= 10 THEN median(ask_usd) END AS median_ask,
                   mode(case_mm ORDER BY case_mm)
            FROM market.fact_listing
            GROUP BY brand, reference
            ORDER BY n DESC, brand, reference
        """).fetchall()
    if len(rows) != 11334 or sum(row[3] for row in rows) != 124042:
        raise ValueError("Unexpected archive coverage. Review the source before publishing.")
    # The component table needs diameter only for the five featured references.
    catalogue = []
    found = set()
    for brand, code, model, count, price, diameter in rows:
        row = [brand, code, model, count, price]
        if FEATURED.get(brand) == code:
            if diameter is None or price is None:
                raise ValueError(f"Missing featured comparison data for {code}")
            row.append(diameter)
            found.add(brand)
        catalogue.append(row)
    if found != set(FEATURED):
        raise ValueError("Missing a featured watch")
    target = ROOT / "docs/assets/catalog.js"
    target.write_text("window.catalog=" + json.dumps(
        catalogue, default=float, allow_nan=False, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    build()
