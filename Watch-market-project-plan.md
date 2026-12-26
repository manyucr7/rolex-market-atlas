# Luxury Watch Market Analytics

## First case study · Does the same Rolex cost less in Hong Kong?

**Audience** — A collector deciding which markets deserve a closer look. A secondary audience is an analytics hiring manager who wants to inspect the reasoning, SQL and evidence.

**Decision** — Identify markets with consistently lower advertised prices for comparable references. Show how much of an apparent price difference depends on which watches are available. Leave taxes, authentication, condition and negotiated sale price outside the comparison unless they are observed.

## Evidence from the pilot

I recalculated these results from the November and December 2026 editions of [Timepiece Hunter’s public tables](https://github.com/timepiecehunter/used-rolex-prices). Each input price is the median USD asking price for one reference in one seller country on the snapshot date. Each reference receives one vote, regardless of how many listings it has.

| Snapshot | Available references, HK / US | Gap using all available references | Shared references | Gap using only shared references | HK lower |
|---|---:|---:|---:|---:|---:|
| 10 Nov 2026 | 46 / 134 | +9.0% | 45 | −11.3% | 43 of 45 |
| 13 Dec 2026 | 49 / 145 | +6.7% | 49 | −7.8% | 45 of 49 |

In December, all 49 eligible Hong Kong references also appeared in the US. Holding that set fixed left the Hong Kong median at $15,110 and moved the US median from $14,155 to $16,395. This explains the reversal without changing a single asking price. The two snapshots may contain many of the same watches, so the second observation is a consistency check.

The **ratio of the two medians** answers how the midpoint of each basket compares. The **median of the individual reference gaps** answers how much lower or higher a typical matched reference was. For December these are −7.8% and −13.6% respectively. Show the former when demonstrating the effect of matching. Use the latter alongside the reference breakdown. Requiring at least two sources on each side leaves 47 pairs and the latter estimate still rounds to −13.6%.

One concrete example is GMT-Master II 126710BLRO. The Hong Kong median was $22,656 from 12 listings across four sources. The US median was $26,435 from 16 listings across seven sources. The difference of $3,779 is a gross asking-price gap. Individual configurations, condition, dealer mix, taxes and fees can differ.

### Reproduce the comparison

Download [the source revision used here](https://github.com/timepiecehunter/used-rolex-prices/tree/a0721b27f9f8c6a45bed5bbcda3a1460c5884eee). From the extracted folder, run this Python example using only the standard library. Change the two country codes to test another comparison.

```python
import csv
from pathlib import Path
from statistics import median

market, base = "HK", "US"
for month in ["2026-11", "2026-12"]:
    prices = {market: {}, base: {}}
    with (Path(month) / "reference_country_prices.csv").open(encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            country, ref = row["country_code"], row["reference"]
            if country in prices:
                assert ref not in prices[country]
                prices[country][ref] = float(row["median_asking_usd"])
    left, right = prices[market], prices[base]
    shared = left.keys() & right.keys()
    if not shared:
        print(month, "No shared references")
        continue
    raw = median(left.values()) / median(right.values()) - 1
    matched = median(left[r] for r in shared) / median(right[r] for r in shared) - 1
    typical = median(left[r] / right[r] - 1 for r in shared)
    lower = sum(left[r] < right[r] for r in shared)
    print(month, len(left), len(right), f"{raw:+.1%}", len(shared),
          f"{matched:+.1%}", f"{typical:+.1%}", lower)
```

## Which data belongs where

| Input | What one row represents | Use and constraints |
|---|---|---|
| [Timepiece Hunter](https://github.com/timepiecehunter/used-rolex-prices) · reference prices | Date × seller country × reference | Main dashboard. December has 894 rows, 159 references and 19 represented seller markets. The publisher applies coverage and outlier screens. Missing rows mean unavailable comparisons. |
| Same source · country summary | Date × seller country | Show source concentration and coverage. The publisher compares each market against a worldwide benchmark. Recompute comparisons against a selected country separately. |
| Same source · stock age | Date × model family | Age of inventory still advertised on that date. The sample covers dealers reporting usable listing dates. |
| Same source · sell-through | Date × source set × model family | Dealer-marked sold within 7 or 14 days among eligible new listings. Source sets overlap. Each edition can include previously followed listings. Never sum across sets or snapshots. |
| [SoldSignal weekly archive](https://www.kaggle.com/datasets/malekoweis/soldsignal-weekly-resale-price-index) · [feed](https://www.aiplannermail.com/free-resale-price-api/) | ISO week × item | Optional separate watchlist. Nine watches across nine weeks, 2026-W44 through W52, all labelled ASK in the pilot. Five Rolex, one Omega, one Tudor, one Cartier and one Seiko. Ignore the duplicate latest file. Retain sample counts, stale flags and actual update dates. |
| [Philmore Koung’s watch listings](https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings) · [source notes](https://github.com/philmorefkoung/Webscrapped-Watch-Dataset) | One historic listing record | Separate cleaning and exploratory analysis. Version 1 was released 16 Sep 2023. No observation date, country, reliable listing ID, transaction price, dedicated box/papers fields or MSRP. Keep raw records out of public downloads. The licence field is “Other” and the description says free to use. |

**Credit for the adapted calculations** — Timepiece Hunter (timepiecehunter.com), [Where used Rolex is cheapest](https://timepiecehunter.com/research/where-used-rolex-is-cheapest), editions 2026-11 and 2026-12, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Country pairing, weighting, filters and calculations are original adaptations. Credit [SoldSignal](https://www.aiplannermail.com/free-resale-price-api/) separately under CC BY 4.0 if its series is included. Carry credits into the dashboard and repository.

### Five-brand cleaning exercise

The pilot read all fields as text with blank strings preserved. Keep a raw copy and an exclusion reason for every row. The file has 284,491 rows, including 147,285 for Rolex, Omega, Tudor, Patek Philippe and Audemars Piguet. Requiring a positive parsed dollar asking price and nonblank reference leaves 125,392 candidate rows. Overlapping problems should appear separately in the quality report.

1. Preserve punctuation in references, uppercase letters and remove whitespace in a separate matching field. Include the brand in the key. Keep suffixes and use a reviewed mapping table to combine variants. For example, 15500ST and 15500ST.OO.1220ST.03 have different specificity.
2. Strip dollar signs and commas after validating the format. Preserve “Price on request” as its own unavailable-price category. Report how often prices are withheld by brand before comparing distributions.
3. Coalesce the two condition fields, checking conflicts first. This reduces missing condition from 74,010 to 2,441 in the five-brand sample. Rolex listing titles are missing in that sample, so title-based box and papers inference would bias brand comparisons.
4. Flag 5,913 repeated rows among the candidates when ignoring the exported index. Identical attributes can describe distinct watches. Test both retaining and collapsing exact repeats. Flag unusual prices for review and report whether conclusions change.
5. Example check using exact normalized codes, with repeats retained. Among “Very good” watches, 126710BLRO had a $22,133 median (164 rows) and 126710BLNR had a $19,126.50 median (162 rows). After collapsing repeats, medians were $22,098 and $19,095. Both are GMTs. This describes a reference difference and cannot isolate the value of a complication.

## Build sequence

| Milestone | Work | Done when |
|---|---|---|
| 1 · Frame and audit | Write the question, population, unit of comparison and exclusions. Pin source versions. Profile the raw listing archive in Python and publish the quality counts. | Another analyst can reconcile the row counts and tell what each date means. |
| 2 · Model and query | Use [DuckDB](https://duckdb.org/docs/current/data/csv/overview) locally. Read reference codes as strings. Pair country rows on snapshot and exact reference. Calculate each baseline before the inner join. Keep one table for each grain above. | SQL reproduces both rows of the pilot table and a hand calculation for 126710BLRO. |
| 3 · Explain and challenge | Test the gap by model, source count and snapshot. For each comparison display the number of common references. Check whether a handful of references drive the result. | Write three findings, one finding that changed after a check, and one question the data cannot answer. |
| 4 · Visualize and publish | Export approved aggregate CSVs. Build in [Tableau Public](https://help.tableau.com/current/pro/desktop/en-us/public_faq.htm). Embed on [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) with a screenshot and direct link. | A visitor can see the finding, reproduce a comparison, reset filters and open the methodology on mobile and desktop without signing in. |
| 5 · Refresh if useful | Start with a manual monthly refresh. Later use [GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) for source checks, tests and approved outputs. Tableau Public CSV extracts need republication. A supported Google Sheets connection can refresh daily. | A failed update leaves the last good release visible. The dashboard shows source dates separately from the build timestamp. |

### Dashboard storyboard

1. **Regional comparison.** Default to Hong Kong against the US in December. Show the two gaps side by side, followed by a reference-level chart comparing country prices with a parity line. Clicking a point opens listings and source counts, model and the reference gap. Avoid ranking markets that use very different reference sets without a warning.
2. **Reference explorer.** Start on 126710BLRO. Show ranked country medians with listing and source counts. Offer 126710BLNR, 124060 and 116500LN as comparisons. A missing country gets “insufficient coverage.” Use a restrained charcoal and ivory palette with one gold highlight for the selected watch.
3. **Dealer activity.** Show both the wider and stricter dealer samples. In December the GMT-Master II had 96 of 358 marked sold within 14 days in the wider group and 93 of 279 in the stricter group. Stock age belongs in a separate chart with its own sample. There is no country field in these tables, so disable the country filter here.

### Portfolio checklist

- Lead the README with the finding, an annotated screenshot, **Explore dashboard** and **Read methodology**. Include links to the source tables, reproducible SQL, cleaning notebook, data dictionary and tests. On the dashboard keep **View SQL on GitHub**, **Sources** and the snapshot date in a quiet footer.
- Separate source snapshots, transformations, analysis and approved publication tables. Keep secrets and raw restricted data out of version control. Give code and third-party data separate licence notices.
- Test unique keys, positive prices, valid reference strings, nonnegative counts, 7-day count ≤ 14-day count ≤ eligible listings, and percentage reconciliation. Exclude “All models” totals when adding families. Test no overlap, a single common reference, sparse countries and stale inputs.
- Use an explicit minimum for publishing rankings, for example ten shared references, and test alternatives. A small sample can still be shown as a labelled case study. Do not extend a two-date comparison into a long-term trend.

## Projects worth studying

- [Luxury Watches Analytics](https://github.com/srinidhimula/Luxury_Watches_Analytics) separates its inventory overview from completeness and data quality. Adapt that idea by showing the number of usable comparisons beside the finding it affects.
- [ChronoPulse](https://www.chrono24.com/chronopulse.htm) explains the transaction basis of its watch index. Use its distinction between observed sales and asking prices when naming metrics.
- [Tableau’s dashboard guidance](https://help.tableau.com/current/pro/desktop/en-us/dashboards_best_practices.htm) recommends a clear audience, a prominent primary view and a small number of views per screen. Test whether a first-time visitor can explain the price reversal without opening the methodology.

## What to save for later

- [Section 6 of WatchPatrol’s terms](https://www.watchpatrol.net/terms/) prohibits scraping and requires a separate REST agreement for bulk use. [The Pulse](https://www.thepulse.fun/watch-market-data/) lists a free latest-value tier and a $99/month developer tier with history and display terms. Confirm coverage and display rights before integrating either.
- Add a retail comparison only for an exact variant, country, currency, tax convention and effective date. Use asking price divided by matched retail price minus one. A price ratio alone does not measure elasticity. For native-currency observations, use dated [Frankfurter reference rates](https://frankfurter.dev/) and document the quote direction. The pilot regional data already uses USD.
- Keep a listing ID separate from a daily observation key. Count unique active listings as of a date. The guide’s rolling calculation pools listing prices into a median. Measuring time-series volatility would require a consistent series of price changes. A low model residual can flag a record for inspection, without establishing authenticity or a profitable opportunity.
