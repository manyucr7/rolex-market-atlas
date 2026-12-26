-- Run one statement at a time against data/watch_market.duckdb.

-- 01 · Inventory the two schemas before choosing a table.
SELECT table_schema, table_name, table_type
FROM information_schema.tables
WHERE table_schema IN ('market', 'analysis')
ORDER BY table_schema, table_name;

-- 02 · See which keys DuckDB enforces.
SELECT constraint_type, constraint_column_names, referenced_table
FROM duckdb_constraints()
WHERE schema_name = 'market' AND table_name = 'fact_price'
  AND constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY')
ORDER BY constraint_type, referenced_table;

-- 03 · Count rows, unique codes and unique brand/code pairs.
SELECT COUNT(*) AS listing_rows,
       COUNT(DISTINCT reference) AS codes,
       COUNT(DISTINCT (brand, reference)) AS brand_codes
FROM market.fact_listing;

-- 04 · Find codes attached to multiple brand labels.
SELECT reference, COUNT(DISTINCT brand) AS brands,
       STRING_AGG(DISTINCT brand, ', ' ORDER BY brand) AS labels,
       COUNT(*) AS listing_rows
FROM market.fact_listing
GROUP BY reference
HAVING COUNT(DISTINCT brand) > 1
ORDER BY listing_rows DESC, reference
LIMIT 5;

-- 05 · See why reported model belongs on the observation.
SELECT reported_model, COUNT(*) AS listing_rows
FROM market.fact_listing
WHERE brand = 'Rolex' AND reference = '126600'
GROUP BY reported_model
ORDER BY listing_rows DESC;

-- 06 · Audit coverage and median asking prices by brand.
SELECT brand, COUNT(*) AS listing_rows,
       COUNT(*) - COUNT(condition) AS missing_condition,
       COUNT(DISTINCT reference) AS codes,
       MEDIAN(ask_usd) AS median_usd
FROM market.fact_listing
GROUP BY brand
ORDER BY listing_rows DESC;

-- 07 · Build the two comparison groups.
SELECT reference, COUNT(*) AS listing_rows, MEDIAN(ask_usd) AS median_usd
FROM market.fact_listing
WHERE brand = 'Rolex'
  AND condition = 'Very good'
  AND reference IN ('126710BLRO', '126710BLNR')
GROUP BY reference
ORDER BY reference;

-- 08 · Use a CTE and conditional aggregation to calculate the gap.
WITH medians AS (
    SELECT MEDIAN(ask_usd) FILTER (WHERE reference = '126710BLRO') AS blro,
           MEDIAN(ask_usd) FILTER (WHERE reference = '126710BLNR') AS blnr
    FROM market.fact_listing
    WHERE brand = 'Rolex' AND condition = 'Very good'
      AND reference IN ('126710BLRO', '126710BLNR')
)
SELECT blro, blnr, ROUND(100.0 * (blro / NULLIF(blnr, 0) - 1), 2) AS gap_pct
FROM medians;

-- 09 · Diagnostic only. The incomplete join exposes cross-month pairs.
SELECT h.snapshot_date AS hk_date, u.snapshot_date AS us_date,
       COUNT(*) AS pairs
FROM market.fact_price AS h
JOIN market.fact_price AS u
  ON h.brand = u.brand AND h.reference = u.reference
WHERE h.country_code = 'HK' AND u.country_code = 'US'
GROUP BY h.snapshot_date, u.snapshot_date
ORDER BY hk_date, us_date;

-- 10 · Match the full comparison key and count lower Hong Kong prices.
SELECT h.snapshot_date, COUNT(*) AS matched_refs,
       COUNT(*) FILTER (WHERE h.median_asking_usd < u.median_asking_usd) AS hk_lower
FROM market.fact_price AS h
JOIN market.fact_price AS u
  ON h.brand = u.brand AND h.reference = u.reference
 AND h.snapshot_date = u.snapshot_date
WHERE h.country_code = 'HK' AND u.country_code = 'US'
GROUP BY h.snapshot_date
ORDER BY h.snapshot_date;

-- 11 · Inspect the actual observations behind one comparison.
SELECT snapshot_date, reference, local_usd, us_usd,
       local_listings, us_listings, ROUND(gap_pct, 2) AS gap_pct
FROM analysis.us_pairs
WHERE country_code = 'HK' AND reference = '126710BLRO'
ORDER BY snapshot_date;

-- 12 · Establish the unrestricted December baseline.
SELECT country_code, COUNT(*) AS refs, MEDIAN(median_asking_usd) AS midpoint_usd
FROM market.fact_price
WHERE snapshot_date = DATE '2026-12-13' AND country_code IN ('HK', 'US')
GROUP BY country_code
ORDER BY country_code;

-- 13 · Separate a basket comparison from the typical per-reference gap.
SELECT COUNT(*) AS pairs, MEDIAN(local_usd) AS hk_midpoint,
       MEDIAN(us_usd) AS us_midpoint,
       ROUND(100.0 * (MEDIAN(local_usd) / MEDIAN(us_usd) - 1), 1) AS basket_pct,
       ROUND(MEDIAN(gap_pct), 1) AS typical_pair_pct
FROM analysis.us_pairs
WHERE country_code = 'HK' AND snapshot_date = DATE '2026-12-13';

-- 14 · Use the reusable market view for both snapshots.
SELECT snapshot_date, local_refs, us_refs, matched_refs,
       ROUND(available_gap_pct, 1) AS available_pct,
       ROUND(matched_gap_pct, 1) AS matched_pct,
       ROUND(typical_pair_gap_pct, 1) AS typical_pair_pct
FROM analysis.market_summary
WHERE country_code = 'HK'
ORDER BY snapshot_date;

-- 15 · Find country snapshots without a reference-level price.
SELECT f.snapshot_date, c.country, f.listings_analysed,
       COUNT(p.reference) AS price_rows
FROM market.fact_country AS f
JOIN market.dim_country AS c ON f.country_code = c.country_code
LEFT JOIN market.fact_price AS p
  ON f.country_code = p.country_code AND f.snapshot_date = p.snapshot_date
GROUP BY f.snapshot_date, c.country, f.listings_analysed
HAVING COUNT(p.reference) = 0
ORDER BY f.listings_analysed DESC, c.country, f.snapshot_date
LIMIT 5;

-- 16 · Rank the two most represented codes per brand above a sample floor.
SELECT brand, reference, listing_rows, model_labels,
       DENSE_RANK() OVER (
           PARTITION BY brand ORDER BY listing_rows DESC
       ) AS position
FROM analysis.reference_summary
WHERE listing_rows >= 100
QUALIFY position <= 2
ORDER BY brand, position, reference;

-- 17 · Compute the dealer-marked rate from counts.
SELECT source_set, sold_within_14_days, listings,
       ROUND(100.0 * sold_within_14_days / listings, 1) AS marked_pct
FROM market.fact_sell_through
WHERE model = 'GMT-Master II' AND snapshot_date = DATE '2026-12-13'
ORDER BY source_set;

-- 18 · View active inventory age alongside one dealer cohort.
SELECT model, followed, marked_14d, ROUND(marked_14d_pct, 1) AS marked_pct,
       active_sample, active_median_days
FROM analysis.dealer_activity
WHERE snapshot_date = DATE '2026-12-13' AND source_set = 'wider'
  AND model IN ('Submariner', 'GMT-Master II', 'Cosmograph Daytona')
ORDER BY marked_pct DESC;

-- 19 · Inspect previous observations before calculating weekly changes.
SELECT week_start, ask_usd,
       LAG(ask_usd) OVER (PARTITION BY slug ORDER BY week_start) AS previous_ask
FROM market.fact_weekly
WHERE slug = 'rolex-gmt-master-ii-pepsi-126710blro'
ORDER BY week_start;

-- 20 · Read guarded weekly changes and sample sizes.
SELECT week_start, sample_size, ask_usd, prev_ask,
       ROUND(weekly_change_pct, 2) AS change_pct
FROM analysis.weekly_changes
WHERE slug = 'rolex-gmt-master-ii-pepsi-126710blro'
ORDER BY week_start DESC
LIMIT 3;

-- 21 · Solution to exercise 3. Test the sensitivity of the median pair gap.
SELECT COUNT(*) AS pairs, ROUND(MEDIAN(gap_pct), 1) AS typical_gap_pct
FROM analysis.us_pairs
WHERE country_code = 'HK' AND snapshot_date = DATE '2026-12-13'
  AND local_sources >= 2 AND us_sources >= 2;
