"""Phase 1 transformations. Source rows are traceable back to the pinned CSV."""

import pandas as pd

from .download import DATA, ROOT, verify_raw

BRANDS = ("Rolex", "Omega", "Tudor", "Patek Philippe", "Audemars Piguet")
PRICE = r"\$(?:\d+|\d{1,3}(?:,\d{3})+)"
# A broad screen for obvious prose. This cannot authenticate a reference.
REFERENCE = r"(?=.*[0-9])[A-Z0-9][A-Z0-9./_-]*"
KEYS = {
    "reference_country_prices": ["snapshot_date", "country_code", "reference"],
    "country_summary": ["snapshot_date", "country_code"],
    "stock_age_by_model": ["snapshot_date", "model"],
    "sell_through_new_listings": ["snapshot_date", "source_set", "model"],
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read_listings():
    raw = pd.read_csv(DATA / "raw/koung/Watches.csv", dtype=str, keep_default_na=False)
    raw.index = pd.RangeIndex(1, len(raw) + 1, name="source_row")
    return raw


def parse_price(series):
    text = series.str.strip()
    numeric = text.where(text.str.fullmatch(PRICE)).str.replace(r"[$,]", "", regex=True)
    amount = pd.to_numeric(numeric, errors="coerce").astype("Int64")
    status = pd.Series("invalid format", index=text.index)
    status[text.eq("")] = "blank"
    status[text.eq("Price on request")] = "withheld"
    status[amount.le(0).fillna(False)] = "nonpositive"
    status[amount.gt(0).fillna(False)] = "priced"
    return amount.where(amount.gt(0)), status


def clean_listings(raw):
    """Return the five-brand cohort, with both flags and one decision per row."""
    a = raw.loc[raw.brand.isin(BRANDS)].copy()
    a["ask_usd"], a["price_status"] = parse_price(a.price)
    a["reference"] = a.ref.str.upper().str.replace(r"\s+", "", regex=True)
    a["reference_blank"] = a.reference.eq("")
    a["reference_review"] = (
        ~a.reference.str.fullmatch(REFERENCE)
        | a.reference.str.len().gt(30)
        | a.ref.str.split().str.len().gt(3)
    ) & ~a.reference_blank

    # First failure determines the reason. The underlying flags preserve overlaps.
    a["decision"] = "eligible"
    a.loc[a.reference_review, "decision"] = "review reference"
    a.loc[a.reference_blank, "decision"] = "missing reference"
    a.loc[a.price_status.ne("priced"), "decision"] = "unavailable price"

    left = a.cond.astype("string").str.strip().replace("", pd.NA)
    right = a.condition.astype("string").str.strip().replace("", pd.NA)
    a["condition_conflict"] = left.notna() & right.notna() & left.ne(right)
    a["condition_clean"] = left.fillna(right).mask(a.condition_conflict)
    year = a.yop.str.extract(r"^(\d{4})(?: \(Approximation\))?$", expand=False).astype("Int64")
    a["year_approximate"] = a.yop.str.endswith("(Approximation)")
    a["year_review"] = ~a.yop.isin(["Unknown", ""]) & ~year.between(1800, 2023).fillna(False)
    a["production_year"] = year.mask(a.year_review)
    size = a["size"].str.replace(",", ".", regex=False).str.extract(
        r"^(\d+(?:\.\d+)?) mm$", expand=False
    )
    a["case_mm"] = pd.to_numeric(size, errors="coerce")
    a["size_review"] = a["size"].ne("") & ~a.case_mm.between(10, 70)
    a["case_mm"] = a.case_mm.mask(a.size_review)

    # Keep all copies. An identical description may refer to a different watch.
    a["repeat_after_first"] = a.duplicated(subset=raw.columns.drop("Unnamed: 0"))
    return a


def price_candidates(cohort):
    a = cohort[cohort.decision.eq("eligible")].copy()
    grouped = a.groupby(["brand", "reference"]).ask_usd
    a["peer_rows"] = grouped.transform("size")
    q1 = grouped.transform("quantile", q=0.25)
    q3 = grouped.transform("quantile", q=0.75)
    spread = q3 - q1
    outside = ~a.ask_usd.between(q1 - 1.5 * spread, q3 + 1.5 * spread)
    a["price_review"] = outside.astype("boolean").where((a.peer_rows >= 20) & (spread > 0))
    return a.rename(columns={"cond": "cond_raw", "condition": "condition_raw",
                             "condition_clean": "condition", "ref": "reference_raw",
                             "price": "price_raw", "size": "size_raw", "yop": "year_raw",
                             "mvmt": "movement", "casem": "case_material",
                             "bracem": "bracelet_material"}).drop(columns=["Unnamed: 0"]).reset_index()


def check_key(table, key):
    require(not table[key].isna().any().any(), f"Missing part of key {key}")
    require(not table.duplicated(key).any(), f"Repeated key {key}")


def read_timepiece():
    tables = {}
    for name, key in KEYS.items():
        parts = []
        for path in sorted((DATA / "raw/timepiece").glob(f"*/{name}.csv")):
            t = pd.read_csv(path, dtype={"reference": str}, parse_dates=["snapshot_date"])
            require(t.snapshot_date.dt.strftime("%Y-%m").eq(path.parent.name).all(), "Wrong month")
            parts.append(t)
        table = pd.concat(parts, ignore_index=True)
        check_key(table, key)
        tables[name] = table
    prices = tables["reference_country_prices"]
    require((prices[["median_asking_usd", "worldwide_median_usd", "listings", "sources"]] > 0)
            .all().all(), "Nonpositive price or coverage")
    require(prices.sources.le(prices.listings).all(), "Impossible source count")
    summary = tables["country_summary"]
    require(summary.ranked.eq(summary.gap_percent.notna()).all(), "Country ranking mismatch")
    stock = tables["stock_age_by_model"]
    require((stock.p25_days.le(stock.median_days_on_sale) &
             stock.median_days_on_sale.le(stock.p75_days)).all(), "Quartiles out of order")
    sales = tables["sell_through_new_listings"]
    require((sales.sold_within_7_days.ge(0) &
             sales.sold_within_7_days.le(sales.sold_within_14_days) &
             sales.sold_within_14_days.le(sales.listings)).all(), "Impossible sale counts")
    for days in [7, 14]:
        col = f"sold_within_{days}_days"
        error = (100 * sales[col] / sales.listings - sales[col + "_percent"]).abs()
        require(error.le(0.051).all(), "Check rates and denominators")
    return tables


def read_weekly():
    folder = DATA / "raw/soldsignal"
    paths = sorted(folder.glob("resale_prices_????-W??.csv"))
    require(paths[-1].read_bytes() == (folder / "resale_prices_latest.csv").read_bytes(),
            "Latest CSV has changed. Check the dated files.")
    source = pd.concat([pd.read_csv(p) for p in paths], ignore_index=True)
    w = source.loc[source.category.eq("watches"), [
        "week", "slug", "name", "price", "priceType", "sampleSize", "updated",
        "staleSource", "lowSample", "basis", "url"
    ]].copy()
    check_key(w, ["week", "slug"])
    require(w.priceType.eq("ASK").all() and w.price.gt(0).all() and w.sampleSize.gt(0).all(),
            "Review weekly watch types, prices and sample sizes")
    w["updated"] = pd.to_datetime(w.updated, utc=True)
    require(w.updated.dt.strftime("%G-W%V").eq(w.week).all(), "Update outside labelled week")
    return w.rename(columns={"price": "ask_usd", "priceType": "price_type",
                             "sampleSize": "sample_size", "staleSource": "stale_source",
                             "lowSample": "low_sample"})


def build():
    verify_raw()
    raw = read_listings()
    a = clean_listings(raw)
    eligible = price_candidates(a)
    tables = {"listings": eligible, **read_timepiece(), "weekly_watches": read_weekly()}
    decisions = a[["decision", "price_status", "reference_blank", "reference_review",
                   "condition_conflict", "repeat_after_first", "year_review", "size_review"]]
    ledger = raw[["brand"]].join(decisions)
    ledger["decision"] = ledger.decision.fillna("outside scope")
    require(len(ledger) == len(raw) and ledger.index.is_unique, "Source records lost")
    require(ledger.decision.eq("eligible").sum() == len(eligible), "Row count mismatch")
    for name in ["review", "processed"]:
        (DATA / name).mkdir(exist_ok=True)
    ledger.reset_index().to_parquet(DATA / "review/row_decisions.parquet", index=False)
    a.loc[a.decision.eq("review reference"), ["brand", "ref", "reference"]].reset_index().to_parquet(
        DATA / "review/references.parquet", index=False)
    for name, table in tables.items():
        table.to_parquet(DATA / f"processed/{name}.parquet", index=False)
        print(f"{name:32} {len(table):>9,}")
    reports = ROOT / "reports"
    reports.mkdir(exist_ok=True)
    ledger.decision.value_counts().to_csv(reports / "row_counts.csv")
    a.assign(missing_cond=a.cond.eq(""), missing_after=a.condition_clean.isna(),
             withheld=a.price_status.eq("withheld"), eligible=a.decision.eq("eligible")
             ).groupby("brand").agg(
        rows=("brand", "size"), withheld=("withheld", "sum"),
        missing_reference=("reference_blank", "sum"), missing_cond=("missing_cond", "sum"),
        missing_after=("missing_after", "sum"), eligible=("eligible", "sum")
    ).to_csv(reports / "by_brand.csv")
    print(ledger.decision.value_counts().to_string())


if __name__ == "__main__":
    build()
