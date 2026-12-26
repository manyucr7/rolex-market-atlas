-- Each statement creates one independent flat Tableau source. Never join these exports.
-- Rates are fractions (0.10 = 10%). Snapshot labels are discrete controls, not a time series.
-- 1. A single local/US pair per date, market and code. Limit the menu to markets
-- with >= 10 common codes in BOTH snapshots. Basket fields repeat, so use MIN.
WITH included AS (
  SELECT country_code FROM analysis.market_summary GROUP BY 1
  HAVING min(matched_refs) >= 10 AND count(*) = 2
)
SELECT strftime(p.snapshot_date,'%d %b %Y') AS Snapshot, s.country AS Market,
       p.reference AS Code, p.model AS Family,
       p.local_usd AS LocalUSD, p.us_usd AS USUSD, p.gap_pct/100 AS Gap,
       p.local_listings AS LocalListings, p.us_listings AS USListings,
       p.local_sources AS LocalSources, p.us_sources AS USSources,
       s.local_refs AS LocalCodes, s.us_refs AS USCodes,
       s.available_gap_pct/100 AS AllGap, s.matched_gap_pct/100 AS MatchedGap,
       s.typical_pair_gap_pct/100 AS TypicalGap, s.matched_refs AS Matched,
       s.lower_count AS Cheaper,
       median(p.gap_pct/100) OVER (PARTITION BY p.snapshot_date,p.country_code,p.model) AS FamilyGap,
       count(*) OVER (PARTITION BY p.snapshot_date,p.country_code,p.model) AS FamilyN,
       CASE WHEN p.gap_pct < 0 THEN 'Lower' WHEN p.gap_pct > 0 THEN 'Higher' ELSE 'Equal' END AS Direction
FROM analysis.us_pairs p JOIN analysis.market_summary s USING(snapshot_date,country_code)
JOIN included USING(country_code) ORDER BY 1,2,3;

-- 2. One quoted reference per snapshot and country. Missing quotes remain absent.
WITH t AS (
 SELECT strftime(snapshot_date,'%d %b %Y') AS Snapshot, reference AS Code, model AS Family,
        country AS Market, median_asking_usd AS PriceUSD, listings AS Listings, sources AS Sources,
        CASE WHEN country_code='US' THEN 'US' ELSE 'Local' END AS Benchmark
 FROM market.fact_price JOIN market.dim_country USING(country_code)
 WHERE reference IN ('126710BLRO','126710BLNR','124060','116500LN')
)
SELECT *, min(PriceUSD) OVER w AS LowUSD, max(PriceUSD) OVER w AS HighUSD,
       max(PriceUSD) OVER w - min(PriceUSD) OVER w AS SpreadUSD,
       count(*) OVER w AS Markets
FROM t WINDOW w AS (PARTITION BY Snapshot, Code) ORDER BY 1,2,5,4;

-- 3. One model per snapshot. Pivot overlapping dealer sets rather than sum them.
SELECT strftime(snapshot_date,'%d %b %Y') AS Snapshot, model AS Family,
       max(marked_14d) FILTER (source_set='wider') AS WideSold,
       max(followed) FILTER (source_set='wider') AS WideN,
       WideSold::DOUBLE/WideN AS WideRate,
       max(marked_14d) FILTER (source_set='stricter') AS StrictSold,
       max(followed) FILTER (source_set='stricter') AS StrictN,
       StrictSold::DOUBLE/StrictN AS StrictRate,
       max(active_median_days) AS Days, max(active_sample) AS ActiveN
FROM analysis.dealer_activity GROUP BY 1,2 ORDER BY 1,2;

-- 4. Public-facing summary statistics only. Each sample rule is its own basket.
WITH g AS (
 SELECT reference AS Code,
        median(ask_usd) FILTER (condition='Unworn') AS UnwornUSD,
        median(ask_usd) FILTER (condition='Very good') AS GoodUSD,
        countif(condition='Unworn') AS UnwornN, countif(condition='Very good') AS GoodN
 FROM market.fact_listing WHERE brand='Rolex' AND condition IN ('Unworn','Very good')
 GROUP BY reference
), eligible AS (
 SELECT *, UnwornUSD/GoodUSD-1 AS Premium
 FROM g CROSS JOIN (VALUES (10),(20),(30)) AS sizes(Cutoff)
 WHERE least(UnwornN,GoodN)>=Cutoff
)
SELECT Code, UnwornUSD, GoodUSD, UnwornN, GoodN, Premium,
       concat(Cutoff, ' per condition') AS MinimumRows,
       median(Premium) OVER cwin AS TypicalPremium, count(*) OVER cwin AS Eligible,
       countif(Premium>0) OVER cwin AS Positive, countif(Premium>0.10) OVER cwin AS OverTen,
       CASE WHEN Premium>0.10 THEN 'Over 10%' ELSE 'At or below 10%' END AS Threshold,
       row_number() OVER (PARTITION BY Cutoff ORDER BY Premium DESC,Code) AS Position
FROM eligible WINDOW cwin AS (PARTITION BY Cutoff) ORDER BY 7,13;
