-- Views store calculations so lessons and future reports can share definitions.
-- 1. Each row summarises one observed brand/reference in the historical archive.
CREATE VIEW analysis.reference_summary AS
SELECT brand, reference, COUNT(*) AS listing_rows,
       COUNT(DISTINCT reported_model) AS model_labels,
       MEDIAN(ask_usd) AS median_usd,
       COUNT(*) FILTER (WHERE repeat_after_first) AS repeat_rows,
       COUNT(*) FILTER (WHERE price_review) AS flagged_rows,
       COUNT(*) FILTER (WHERE price_review IS NULL) AS unassessed_rows
FROM market.fact_listing
GROUP BY brand, reference;

-- 2. Compare each market with the US on the same date and exact reference.
-- The primary key guarantees at most one matching US row per local row.
CREATE VIEW analysis.us_pairs AS
SELECT p.snapshot_date, p.country_code, p.brand, p.reference, p.model,
       p.median_asking_usd AS local_usd, u.median_asking_usd AS us_usd,
       p.listings AS local_listings, u.listings AS us_listings,
       p.sources AS local_sources, u.sources AS us_sources,
       100.0 * (p.median_asking_usd / u.median_asking_usd - 1) AS gap_pct
FROM market.fact_price AS p
JOIN market.fact_price AS u
  ON p.snapshot_date = u.snapshot_date AND p.brand = u.brand
 AND p.reference = u.reference AND u.country_code = 'US'
WHERE p.country_code <> 'US';

-- 3. Compute unrestricted baskets BEFORE matching. A country with no matches
-- keeps its coverage row and a missing gap. Percentages use 100 = 100%.
CREATE VIEW analysis.market_summary AS
WITH available AS (
    SELECT snapshot_date, country_code, COUNT(*) AS refs,
           MEDIAN(median_asking_usd) AS midpoint
    FROM market.fact_price
    GROUP BY snapshot_date, country_code
), matched AS (
    SELECT snapshot_date, country_code, COUNT(*) AS pairs,
           MEDIAN(local_usd) AS local_midpoint, MEDIAN(us_usd) AS us_midpoint,
           MEDIAN(gap_pct) AS typical_pair_gap_pct,
           COUNT(*) FILTER (WHERE local_usd < us_usd) AS lower_count
    FROM analysis.us_pairs
    GROUP BY snapshot_date, country_code
)
SELECT f.snapshot_date, f.country_code, c.country, f.concentrated,
       COALESCE(a.refs, 0) AS local_refs, COALESCE(u.refs, 0) AS us_refs,
       100.0 * (a.midpoint / u.midpoint - 1) AS available_gap_pct,
       COALESCE(m.pairs, 0) AS matched_refs, m.local_midpoint, m.us_midpoint,
       100.0 * (m.local_midpoint / m.us_midpoint - 1) AS matched_gap_pct,
       m.typical_pair_gap_pct, m.lower_count
FROM market.fact_country AS f
JOIN market.dim_country AS c ON f.country_code = c.country_code
LEFT JOIN available AS a ON f.snapshot_date = a.snapshot_date AND f.country_code = a.country_code
LEFT JOIN available AS u ON f.snapshot_date = u.snapshot_date AND u.country_code = 'US'
LEFT JOIN matched AS m ON f.snapshot_date = m.snapshot_date AND f.country_code = m.country_code
WHERE f.country_code <> 'US';

-- 4. Dealer-marked outcomes. The stricter sample overlaps the wider one.
-- Leave the published 'All models' totals in the base tables only.
CREATE VIEW analysis.dealer_activity AS
SELECT s.snapshot_date, s.model, s.source_set, s.listings AS followed,
       s.sold_within_14_days AS marked_14d,
       100.0 * s.sold_within_14_days / s.listings AS marked_14d_pct,
       a.median_days_on_sale AS active_median_days, a.listings AS active_sample
FROM market.fact_sell_through AS s
LEFT JOIN market.fact_stock_age AS a
  ON s.snapshot_date = a.snapshot_date AND s.model = a.model
WHERE s.model <> 'All models';

-- 5. A prior observation is only a prior WEEK if the dates are seven days apart.
CREATE VIEW analysis.weekly_changes AS
WITH previous AS (
    SELECT *, LAG(week_start) OVER series AS prev_week,
           LAG(ask_usd) OVER series AS prev_ask,
           LAG(stale_source) OVER series AS prev_stale,
           LAG(low_sample) OVER series AS prev_low_sample
    FROM market.fact_weekly
    WINDOW series AS (PARTITION BY slug ORDER BY week_start)
)
SELECT *, CASE WHEN week_start - prev_week = 7
                    AND NOT (stale_source OR prev_stale OR low_sample OR prev_low_sample)
               THEN 100.0 * (ask_usd / prev_ask - 1)
          END AS weekly_change_pct
FROM previous;
