-- One target per watch and ISO week. Monday is the week key. Updated is the source timestamp.
SELECT week_start, updated, slug, item_name, ask_usd, sample_size, stale_source, low_sample
FROM market.fact_weekly
WHERE slug LIKE 'rolex-%'
  AND week_start BETWEEN DATE '2026-10-26' AND DATE '2026-12-21'
ORDER BY slug, week_start;

-- Independent cross-section. No join to the weekly series and no use of year as a listing date.
SELECT reference, condition, production_year, year_approximate, ask_usd, repeat_after_first
FROM market.fact_listing
WHERE brand = 'Rolex' AND condition IN ('Unworn', 'Very good')
ORDER BY source_row;
