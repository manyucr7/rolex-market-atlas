"""Build the five-brand Studio catalogue from the historical listing archive."""
import json

import duckdb

from .database import DB, ROOT

# These original studies use the archive mode for diameter. Newer studies supply nominal sizes in editions.js.
FEATURED = {
    "Rolex": {
        "126710BLRO", "126334", "16570", "116500LN", "124300", "16610"
    },
    "Omega": {
        "310.30.42.50.01.002", "210.90.42.20.01.001", "215.30.44.21.03.001", "220.10.41.21.10.001", "168.005", "3510.50"
    },
    "Tudor": {
        "79030B", "79360N", "79830RB", "25407N", "79250BA", "28500"
    },
    "Audemars Piguet": {
        "15500ST.OO.1220ST.01", "26331ST.OO.1220ST.01", "15202ST.OO.1240ST.01", "26420SO.OO.A600CA.01", "15720ST.OO.A027CA.01", "26574ST.OO.1220ST.02"
    },
    "Patek Philippe": {
        "5711/1A-010", "5167A-001", "5524G-001", "5205G-013", "5172G-001", "5320G-001"
    },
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
    # The component table needs diameter only for the featured references.
    catalogue = []
    found = set()
    for brand, code, model, count, price, diameter in rows:
        row = [brand, code, model, count, price]
        if code in FEATURED.get(brand, ()):
            if diameter is None or price is None:
                raise ValueError(f"Missing featured comparison data for {code}")
            row.append(diameter)
            found.add((brand, code))
        catalogue.append(row)
    if found != {(brand, c) for brand, codes in FEATURED.items() for c in codes}:
        raise ValueError("Missing a featured watch")
    target = ROOT / "docs/assets/catalog.js"
    target.write_text("window.catalog=" + json.dumps(
        catalogue, default=float, allow_nan=False, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    build()
