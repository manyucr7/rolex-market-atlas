# Rolex Market Atlas

[Live dashboard](https://manyucr7.github.io/rolex-market-atlas/) · [Tableau Public](https://public.tableau.com/app/profile/abhimanyu.lakra/viz/Rolex-Market-Atlas/01Markets) · [Workbook](docs/Rolex-Market-Atlas.twbx) · [How I published it](reports/06_release.md)

I love watches. Whenever I came across the same Rolex in two countries, I’d wonder how much of the price difference came down to where it was listed. I picked Hong Kong and the US for my first comparison.

**Hong Kong looked 6.75% more expensive. When I compared the same 49 Rolex references, it came out 7.84% cheaper.** I went back to the data to see what had changed.

| Median asking price per market, 13 December 2026 | Hong Kong | US | Difference |
|---|---:|---:|---:|
| All available references | $15,110 across 49 | $14,155 across 145 | +6.75% |
| Only references in both markets | $15,110 across 49 | $16,395 across 49 | −7.84% |

The Hong Kong number stayed exactly the same. I’d changed which US watches I was comparing it with. Of the 49 shared references, 45 had a lower median asking price in Hong Kong.

That changed how I’d shop for a watch. I’d start with the exact reference, check how many listings support the price and work out how much room there is for extra costs. The data can’t tell me what a buyer paid or whether two examples came with the same papers, service history or wear.

## Three comparisons I keep coming back to

- **[Markets](https://manyucr7.github.io/rolex-market-atlas/)** · I found a similar reversal in the UK. Matching 66 references took the difference from +9.88% to −13.89%.
- **[Watch Library](https://manyucr7.github.io/rolex-market-atlas/references.html?code=126710BLRO)** · For the GMT-Master II Pepsi, the Taiwan median was $4,649 below the US median. Extra costs of about 21.34% of the Taiwan ask would close that gap.
- **[Condition](https://manyucr7.github.io/rolex-market-atlas/condition.html)** · I’d have overestimated the premium for an unworn Pepsi if I’d applied a flat 10%. In the 2023 archive the difference for that reference was 4.53%.

## How I built it

### Phase 1 · Data audit and cleaning

I started with 284,491 listings. After selecting five brands, I had 147,285 rows. I kept 124,042 after checking prices and reference numbers. One detail that nearly changed the whole analysis was that the file had two condition columns. I checked for conflicts before combining them. I kept withheld prices separate from blank prices and flagged repeated rows so I could test their effect.

[Cleaning notebook](notebooks/01_audit_and_cleaning.ipynb) · [Audit and data dictionary](reports/audit.md) · [Source versions](data/sources.json)

### Phase 2 · SQL and data modelling

I found 28 reference codes that appeared under multiple brands, so I used brand and reference together in DuckDB. I kept individual listings, country medians, dealer activity and weekly observations in separate tables. A family’s dealer count would have been repeated across every reference if I’d joined them directly.

[Database model](reports/model.md) · [Table definitions](sql/01_model.sql) · [Views](sql/02_views.sql) · [21 queries](sql/03_workbook.sql) · [SQL notebook](notebooks/02_duckdb_and_sql.ipynb)

### Phase 3 · Exploratory analysis

I compared how the rankings changed when I used one set of watches across countries. The UK looked cheaper than Hong Kong when each had its own US comparison group. Hong Kong came out lower when I restricted all four markets to the same 28 references. I also checked how dealer selection affected the share of listings marked sold within 14 days.

[Exploration notebook](notebooks/03_exploratory_analysis.ipynb) · [Findings and charts](reports/03_findings.md) · [Dealers](https://manyucr7.github.io/rolex-market-atlas/activity.html)

### Phase 4 · Statistical analysis

I compared unworn and very good watches within each reference. I required at least 20 listings on each side. The unworn median was higher for 90 of 91 references, but only 52 cleared 10%. I used a paired sign test to separate those two questions and bootstrapped the gaps to see how sensitive the results were to the watches in the sample.

[Statistical notebook](notebooks/04_statistical_analysis.ipynb) · [Results](reports/04_findings.md) · [Calculations](src/inference.py)

### Phase 5 · Tableau

I built four dashboards around the questions I had while exploring the data. I kept the sample sizes next to the prices and made the family chart highlight matching references without changing the market totals.

[Workbook notes](dashboard/README.md) · [SQL behind the extracts](sql/04_tableau.sql) · [Aggregate tables](dashboard/Data/)

### Phase 6 · GitHub Pages

I used the same four tables for Tableau and the website, then checked the totals against each other. I wrote [Behind the Atlas](https://manyucr7.github.io/rolex-market-atlas/methods.html) to explain the decisions I made. I also built [Watch Studio](https://manyucr7.github.io/rolex-market-atlas/studio.html) because I love comparing the details of two watches side by side.

I started with 30 watches and expanded the collection to 114 references. My favourite example is the [Starbucks next to the Hulk](https://manyucr7.github.io/rolex-market-atlas/studio.html?ref=126610LV&compare=116610LV). Both have a green bezel, but only one has a green dial. I show a historical median only when the brand and reference match the archive and I have at least ten listings.

[Release notes](reports/06_release.md) · [Website build](src/portfolio.py) · [3D watch code](web/collector.js)

### Phase 7 · Price Lab

I tested whether production year helped estimate historical asking prices. I used 10,146 listings across 83 Rolex references. On the 1,523 test listings, adding year reduced the mean absolute error by **$11.05** compared with reference and condition alone. The average miss was still **$3,206**. I included the range and the simpler comparison so the size of that improvement is clear.

I ran a separate weekly forecast comparison on five watches over nine weeks. With just two weeks held out, I’d want more history before drawing conclusions. The [Price Lab](https://manyucr7.github.io/rolex-market-atlas/price-lab.html) shows both experiments. I left out production-year groups with fewer than five training examples from the public explorer, which leaves 420 combinations across 78 references.

[SQL](sql/07_history.sql) · [Model and evaluation](src/price_lab.py) · [Public data export](src/public_lab.py)

## Reproducing my analysis

I used Python 3.12, pandas, DuckDB, Jupyter, Tableau Public and Three.js. The website also works from a checkout of this repository with no database running.

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

<details>
<summary>My rebuild sequence</summary>

I used curl to download the source files. The first run needs internet access. The download script checks the files against my saved manifest. I keep the raw records, review files and DuckDB database local.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m src.download
python -m src.clean
python -m src.database
python -m src.tableau
python -m src.tableau_reader
python -m src.studio_catalog
python -m src.public_lab
python -m src.portfolio
python -m unittest discover -s tests -v
```

The Tableau build regenerates the workbook and uses a local socket for Hyper. I keep any manual workbook edits in a separate copy. I close active notebook connections before rebuilding the database. For changes to the 3D renderer I run `npm ci --prefix web` and `npm run build --prefix web`. I check both watch selectors with `node tests/studio.cjs`. The bundled scripts are already included.

</details>

## Credit and publication

- I used [Philmore Koung’s Luxury Watch Listings](https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings), version 1, September 2023, for historical comparisons. I treated the dollar amounts as USD and kept the underlying listings private.
- I matched the November and December 2026 country tables from [Timepiece Hunter](https://timepiecehunter.com/research/where-used-rolex-is-cheapest) by date and reference. I also used its dealer and inventory tables. [Source revision](https://github.com/timepiecehunter/used-rolex-prices/tree/a0721b27f9f8c6a45bed5bbcda3a1460c5884eee).
- I filtered the [SoldSignal weekly archive](https://www.kaggle.com/datasets/malekoweis/soldsignal-weekly-resale-price-index), version 12, to dated watch observations and renamed fields for the [weekly analysis](https://manyucr7.github.io/rolex-market-atlas/price-lab.html#weekly).

Timepiece Hunter and [SoldSignal](https://www.aiplannermail.com/free-resale-price-api/) are credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This is my independent research. I have no affiliation with the featured brands.
