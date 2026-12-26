-- src.database supplies six temporary input_* views from the Phase 1 Parquet files.
-- A primary key states which values together identify one row.
-- A foreign key prevents a fact from pointing to an unknown dimension member.
CREATE SCHEMA IF NOT EXISTS market;
CREATE SCHEMA IF NOT EXISTS analysis;

-- Drop only project-owned objects, children first. The builder wraps both SQL files
-- and all checks in one transaction so a failed load leaves the old model intact.
DROP VIEW IF EXISTS analysis.weekly_changes;
DROP VIEW IF EXISTS analysis.dealer_activity;
DROP VIEW IF EXISTS analysis.market_summary;
DROP VIEW IF EXISTS analysis.us_pairs;
DROP VIEW IF EXISTS analysis.reference_summary;
DROP TABLE IF EXISTS market.fact_listing;
DROP TABLE IF EXISTS market.fact_price;
DROP TABLE IF EXISTS market.fact_country;
DROP TABLE IF EXISTS market.fact_stock_age;
DROP TABLE IF EXISTS market.fact_sell_through;
DROP TABLE IF EXISTS market.fact_weekly;
DROP TABLE IF EXISTS market.dim_reference;
DROP TABLE IF EXISTS market.dim_country;

-- Observed identifiers only. A reference can have several reported model names.
-- UNION removes duplicate keys and includes references unique to either source.
CREATE TABLE market.dim_reference (
    brand VARCHAR,
    reference VARCHAR,
    PRIMARY KEY (brand, reference)
);
INSERT INTO market.dim_reference
SELECT brand, reference FROM input_listings
UNION
SELECT 'Rolex', reference FROM input_reference_country_prices;

CREATE TABLE market.dim_country (
    country_code VARCHAR PRIMARY KEY,
    country VARCHAR NOT NULL
);
INSERT INTO market.dim_country
SELECT DISTINCT country_code, country FROM input_country_summary;

-- Koung archive. No listing date exists. Production year is a property of a watch.
CREATE TABLE market.fact_listing (
    source_row BIGINT PRIMARY KEY,
    brand VARCHAR NOT NULL,
    reference VARCHAR NOT NULL,
    reported_model VARCHAR,
    condition VARCHAR,
    ask_usd DECIMAL(14,2) NOT NULL CHECK (ask_usd > 0),
    production_year INTEGER,
    year_approximate BOOLEAN,
    case_mm DOUBLE,
    case_material VARCHAR,
    movement VARCHAR,
    bracelet_material VARCHAR,
    repeat_after_first BOOLEAN NOT NULL,
    price_review BOOLEAN,
    FOREIGN KEY (brand, reference) REFERENCES market.dim_reference (brand, reference)
);
INSERT INTO market.fact_listing
SELECT source_row, brand, reference, NULLIF(TRIM(model), ''), condition,
       ask_usd, production_year, year_approximate, case_mm,
       NULLIF(TRIM(case_material), ''), NULLIF(TRIM(movement), ''),
       NULLIF(TRIM(bracelet_material), ''), repeat_after_first, price_review
FROM input_listings;

-- Timepiece Hunter. A country can be observed but unranked. Keep its gap NULL.
CREATE TABLE market.fact_country (
    snapshot_date DATE,
    country_code VARCHAR REFERENCES market.dim_country (country_code),
    ranked BOOLEAN NOT NULL,
    publisher_gap_pct DOUBLE,
    range_low_pct DOUBLE,
    range_high_pct DOUBLE,
    reference_count INTEGER,
    listings_compared INTEGER,
    listings_analysed INTEGER,
    sources_compared INTEGER,
    largest_source_share DOUBLE,
    concentrated BOOLEAN,
    marketplace_sellers BOOLEAN,
    PRIMARY KEY (snapshot_date, country_code),
    CHECK (ranked = (publisher_gap_pct IS NOT NULL))
);
INSERT INTO market.fact_country
SELECT snapshot_date, country_code, ranked, gap_percent, range_low_percent,
       range_high_percent, "references", listings_compared, listings_analysed,
       sources_compared, largest_source_share, concentrated, marketplace_sellers
FROM input_country_summary;

-- One median per reference, market and snapshot. The worldwide value repeats
-- across countries. It is a benchmark and must never be added across rows.
CREATE TABLE market.fact_price (
    snapshot_date DATE,
    country_code VARCHAR,
    brand VARCHAR CHECK (brand = 'Rolex'),
    reference VARCHAR,
    model VARCHAR NOT NULL,
    median_asking_usd DECIMAL(14,2) NOT NULL CHECK (median_asking_usd > 0),
    worldwide_median_usd DECIMAL(14,2) NOT NULL CHECK (worldwide_median_usd > 0),
    listings INTEGER NOT NULL CHECK (listings > 0),
    sources INTEGER NOT NULL CHECK (sources > 0 AND sources <= listings),
    PRIMARY KEY (snapshot_date, country_code, brand, reference),
    FOREIGN KEY (snapshot_date, country_code)
        REFERENCES market.fact_country (snapshot_date, country_code),
    FOREIGN KEY (brand, reference) REFERENCES market.dim_reference (brand, reference)
);
INSERT INTO market.fact_price
SELECT snapshot_date, country_code, 'Rolex', reference, model,
       median_asking_usd, worldwide_median_usd, listings, sources
FROM input_reference_country_prices;

-- Model-level summaries measure different populations. Store separately.
CREATE TABLE market.fact_stock_age (
    snapshot_date DATE,
    model VARCHAR,
    listings INTEGER NOT NULL CHECK (listings > 0),
    sources INTEGER,
    median_days_on_sale DOUBLE,
    p25_days DOUBLE,
    p75_days DOUBLE,
    over_365_days INTEGER,
    under_30_days INTEGER,
    PRIMARY KEY (snapshot_date, model),
    CHECK (p25_days <= median_days_on_sale AND median_days_on_sale <= p75_days)
);
INSERT INTO market.fact_stock_age
SELECT snapshot_date, model, listings, sources, median_days_on_sale, p25_days,
       p75_days, over_365_days, under_30_days
FROM input_stock_age_by_model;

CREATE TABLE market.fact_sell_through (
    snapshot_date DATE,
    source_set VARCHAR CHECK (source_set IN ('wider', 'stricter')),
    model VARCHAR,
    listings INTEGER NOT NULL CHECK (listings > 0),
    sources INTEGER,
    sold_within_7_days INTEGER NOT NULL,
    sold_within_14_days INTEGER NOT NULL,
    first_seen_from DATE,
    first_seen_by TIMESTAMP,
    PRIMARY KEY (snapshot_date, source_set, model),
    CHECK (0 <= sold_within_7_days AND sold_within_7_days <= sold_within_14_days
           AND sold_within_14_days <= listings)
);
INSERT INTO market.fact_sell_through
SELECT snapshot_date, source_set, model, listings, sources, sold_within_7_days,
       sold_within_14_days, first_seen_from, first_seen_by
FROM input_sell_through_new_listings;

-- SoldSignal. The item slug is the source's ID. A date sorts across ISO year boundaries.
CREATE TABLE market.fact_weekly (
    week_start DATE,
    slug VARCHAR,
    item_name VARCHAR NOT NULL,
    ask_usd DECIMAL(14,2) NOT NULL CHECK (ask_usd > 0),
    sample_size INTEGER NOT NULL CHECK (sample_size > 0),
    updated TIMESTAMPTZ,
    stale_source BOOLEAN NOT NULL,
    low_sample BOOLEAN NOT NULL,
    PRIMARY KEY (week_start, slug)
);
INSERT INTO market.fact_weekly
SELECT strptime(week || '-1', '%G-W%V-%u')::DATE, slug, name, ask_usd,
       sample_size, updated, stale_source, low_sample
FROM input_weekly_watches
WHERE price_type = 'ASK';
