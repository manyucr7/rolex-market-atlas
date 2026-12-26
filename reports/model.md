# How the watch database fits together

Before I wrote any joins, I worked out what a row meant in each file. I kept listings, market medians and dealer statistics in separate tables. The same reference can occur in two datasets without representing the same watch, seller, currency conversion or moment in time.

## Enforced relationships

I used these relationships for lookups. If a parent value appears on several child rows, summing it after a join would inflate the total.

```mermaid
erDiagram
    dim_reference ||--o{ fact_listing : "brand + reference"
    dim_reference ||--o{ fact_price : "brand + reference"
    dim_country ||--o{ fact_country : "country_code"
    fact_country ||--o{ fact_price : "snapshot_date + country_code"
```

| Stored table in market | Rows | Unique key | Reason for the boundary |
|---|---:|---|---|
| dim_reference | 11,347 | brand, reference | 28 historical codes cross brand labels. I combined both sources. Preserve ambiguous reported model names on the facts. |
| dim_country | 30 | country_code | Market name is a lookup. Coverage and rank change over time. |
| fact_listing | 124,042 | source_row | One eligible historical record. The key applies only to this archive version. No observation date exists. |
| fact_country | 60 | snapshot_date, country_code | Coverage includes markets without eligible price comparisons. Keep their benchmark gaps null. |
| fact_price | 1,712 | snapshot_date, country_code, brand, reference | Each price is a reference median. Regional input covers Rolex only. |
| fact_stock_age | 29 | snapshot_date, model | Inventory still visible on the snapshot date. |
| fact_sell_through | 40 | snapshot_date, source_set, model | Newly followed records with a full observation period. Wider and stricter sets overlap. |
| fact_weekly | 81 | week_start, slug | One SoldSignal item per ISO week. The first Monday is a period label. The updated column is the observation timestamp. |

The last three tables stand alone. Stock age and sell-through can be compared at the same date and model, with one dealer set selected. They measure separate cohorts. Weekly item slugs have no verified manufacturer crosswalk.

## What I checked

I kept the reference numbers as text and checked each table against its source totals. I tested the country comparison separately because one missing date in a join could silently pair a November ask with a December one.

## Which view answers which question?

| View in analysis | Result grain | Interpretation |
|---|---|---|
| reference_summary | Historical brand and code | Listing count, median, distinct labels, repeated rows and review coverage. All conditions combined. |
| us_pairs | Date, non-US market, brand and code | Local and US medians for an identical code and date. Each side has its own coverage counts. |
| market_summary | Date and non-US market | All available vs matched basket gaps and median individual gap. 58 rows, including 21 with no shared pairs. |
| dealer_activity | Date, model and source set | 14-day marked rate and active stock age. Never sum across source sets. Totals excluded. |
| weekly_changes | Week and slug | Change from the previous week when both observations pass quality checks. |

**Metric conventions.** The US is the baseline. A negative gap means a lower local advertised midpoint. A percentage column ending in `_pct` uses 100 for 100%. A missing gap means insufficient evidence. A 0% gap means equal prices.

**Three different calculations.** For December, the ratio of Hong Kong and US basket medians minus one is +6.7% using all available codes and −7.8% using the same 49 codes. The median of the 49 individual percentage gaps is −13.6%. Neither method reconstructs a median across individual listings. The country table's publisher gap uses a different, worldwide baseline.

## How I used the model in Tableau

I displayed one market total for each date and country. Highlighting a family keeps the market comparison intact. I calculated the medians again from the underlying pairs whenever I changed the basket. [My workbook notes](../dashboard/README.md) explain how I used each extract.

[Input versions and attribution](../README.md#credit-and-publication) · [Phase 1 definitions](audit.md)
