# How the watch database fits together

[Read the lesson](02_lesson.html) · [Run the notebook](../notebooks/02_duckdb_and_sql.ipynb) · [Table definitions](../sql/01_model.sql) · [View definitions](../sql/02_views.sql) · [Practice queries](../sql/03_workbook.sql)

The first modelling decision is what one row means. We use separate tables for measurements with different units. The same reference can occur in two datasets without representing the same watch, seller, currency conversion or moment in time.

## Enforced relationships

Read each line from the unique parent to its possible children. A line describes a lookup, not permission to sum a parent value after the join.

```mermaid
erDiagram
    dim_reference ||--o{ fact_listing : "brand + reference"
    dim_reference ||--o{ fact_price : "brand + reference"
    dim_country ||--o{ fact_country : "country_code"
    fact_country ||--o{ fact_price : "snapshot_date + country_code"
```

| Stored table in market | Rows | Unique key | Reason for the boundary |
|---|---:|---|---|
| dim_reference | 11,347 | brand, reference | 28 historical codes cross brand labels. Build the union of both sources. Preserve ambiguous reported model names on the facts. |
| dim_country | 30 | country_code | Market name is a lookup. Coverage and rank change over time. |
| fact_listing | 124,042 | source_row | One eligible historical record. The key applies only to this archive version. No observation date exists. |
| fact_country | 60 | snapshot_date, country_code | Coverage includes markets without eligible price comparisons. Keep their benchmark gaps null. |
| fact_price | 1,712 | snapshot_date, country_code, brand, reference | Each price is a reference median. Regional input covers Rolex only. |
| fact_stock_age | 29 | snapshot_date, model | Inventory still visible on the snapshot date. |
| fact_sell_through | 40 | snapshot_date, source_set, model | Newly followed records with a full observation period. Wider and stricter sets overlap. |
| fact_weekly | 81 | week_start, slug | One SoldSignal item per ISO week. The first Monday is a period label. The updated column is the observation timestamp. |

The last three tables stand alone. Stock age and sell-through can be compared at the same date and model, with one dealer set selected. They measure separate cohorts. Weekly item slugs have no verified manufacturer crosswalk.

## How the build works

1. [The Python builder](../src/database.py) exposes each of six Parquet files as an input view during the build. The view names disappear after loading. The saved database has no dependency on an absolute path.
2. [The model script](../sql/01_model.sql) declares typed columns, primary keys, foreign keys and checks. Parent tables load before child tables. Reference codes stay text, price columns use fixed-point decimals and snapshots use dates. We retain selected analytical fields. Phase 1 Parquet and the row ledger preserve the fuller audit trail.
3. [The view script](../sql/02_views.sql) defines reusable calculations without storing extra copies of the results. Table counts must reconcile to the six files before commit. A failed build rolls back.
4. [The SQL workbook](../sql/03_workbook.sql) has the same 21 queries as the notebook. Run statements individually against the prepared database. The ninth query intentionally omits a join key to demonstrate the failure.

The database is local and ignored by Git. Close connections before rebuilding with `python -m src.database`. Rebuilds replace the named project tables and views. Save your own experiments in a separate schema or SQL file.

## Which view answers which question?

| View in analysis | Result grain | Interpretation |
|---|---|---|
| reference_summary | Historical brand and code | Listing count, median, distinct labels, repeated rows and review coverage. All conditions combined. |
| us_pairs | Date, non-US market, brand and code | Local and US medians for an identical code and date. Each side has its own coverage counts. |
| market_summary | Date and non-US market | All available vs matched basket gaps and median individual gap. 58 rows, including 21 with no shared pairs. |
| dealer_activity | Date, model and source set | 14-day marked rate and active stock age. Never sum across source sets. Totals excluded. |
| weekly_changes | Week and slug | Change from the previous week when both observations pass quality checks. |

**Metric conventions.** The US is the baseline. A negative gap means a lower local advertised midpoint. A percentage column ending in `_pct` uses 100 for 100%. In Tableau show a percent suffix or divide by 100 before applying percentage formatting. A missing gap means insufficient evidence. A 0% gap means equal prices.

**Three different calculations.** For December, the ratio of Hong Kong and US basket medians minus one is +6.7% using all available codes and −7.8% using the same 49 codes. The median of the 49 individual percentage gaps is −13.6%. Neither method reconstructs a median across individual listings. The country table's publisher gap uses a different, worldwide baseline.

## Future Tableau work

Use one view at a time. Expose date, country and paired coverage on regional comparisons. Display a single precomputed basket result for a given market and date. A reference or model filter requires recalculating the medians from the pairs, since a whole-market summary cannot react to an individual reference selection. Avoid attaching summary rows to listings and summing them. Review publication rights and exclusions before exporting any data.

[Input versions and attribution](../README.md#credit-and-publication) · [Phase 1 definitions](audit.md)
