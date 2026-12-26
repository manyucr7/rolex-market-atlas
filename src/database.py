"""Build the project's local DuckDB model from the six Phase 1 Parquet files."""
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data/watch_market.duckdb"
PROCESSED = ROOT / "data/processed"
INPUTS = {
    "listings": "fact_listing",
    "reference_country_prices": "fact_price",
    "country_summary": "fact_country",
    "stock_age_by_model": "fact_stock_age",
    "sell_through_new_listings": "fact_sell_through",
    "weekly_watches": "fact_weekly",
}


def build(path=DB, inputs=PROCESSED):
    """Update the model in one transaction. Input views are session-local."""
    with duckdb.connect(str(path)) as db:
        db.execute("SET TimeZone = 'UTC'")
        db.execute("BEGIN")
        try:
            for name in INPUTS:
                source = inputs / f"{name}.parquet"
                if not source.exists():
                    raise FileNotFoundError(f"{source} is missing. Run python -m src.clean first.")
                db.read_parquet(str(source)).create_view("input_" + name)
            for filename in ("01_model.sql", "02_views.sql"):
                db.execute((ROOT / "sql" / filename).read_text(encoding="utf-8"))
            for name, fact in INPUTS.items():
                n = db.table("input_" + name).count("*").fetchone()[0]
                loaded = db.table("market." + fact).count("*").fetchone()[0]
                if loaded != n or loaded == 0:
                    raise ValueError(f"{fact} has {loaded} rows for {n} inputs")
                print(f"{fact:<24} {loaded:>9,} rows")
                db.execute("DROP VIEW input_" + name)
            db.execute("COMMIT")
        except Exception:
            db.execute("ROLLBACK")
            raise
    print(f"Ready · {path.name}")


if __name__ == "__main__":
    build()
