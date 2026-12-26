# Rolex Market Atlas

[Explore the interactive portfolio](https://manyucr7.github.io/rolex-market-atlas/) · [View on Tableau Public](https://public.tableau.com/app/profile/abhimanyu.lakra/viz/Rolex-Market-Atlas/01Markets) · [Download the Tableau workbook](https://manyucr7.github.io/rolex-market-atlas/Rolex-Market-Atlas.twbx) · [Follow the release walkthrough](reports/06_release.md)

**Is the same Rolex cheaper in Hong Kong?** In the December 2026 snapshot, 45 of 49 matched references had a lower median asking price there than in the US. The comparison reverses when we include every available code. This project shows why the choice of comparison group matters.

## Explore the portfolio

| Question | Try it |
|---|---|
| Does the reversal hold elsewhere? | [Markets](https://manyucr7.github.io/rolex-market-atlas/) · Switch to the UK, highlight a family and inspect the underlying codes. |
| When does a price advantage disappear? | [Watch Library](https://manyucr7.github.io/rolex-market-atlas/references.html) · Add hypothetical costs to one market. |
| How much does the dealer sample matter? | [Dealers](https://manyucr7.github.io/rolex-market-atlas/activity.html) · Compare overlapping samples and inspect their denominators. |
| Is a 10% condition adjustment justified? | [Condition](https://manyucr7.github.io/rolex-market-atlas/condition.html) · Change the sample rule and rerun the sign test. |
| What sits beneath a watch dial? | [Watch Studio](https://manyucr7.github.io/rolex-market-atlas/studio.html) · Compare 30 illustrated references across five brands, isolate eight components, try different bands and search Chrono24 by reference. |
| Can I reproduce the result? | [Behind the Atlas](https://manyucr7.github.io/rolex-market-atlas/methods.html) · Trace one pair back to the data and SQL. |
| How close are the estimates? | [Price Lab](https://manyucr7.github.io/rolex-market-atlas/price-lab.html) · Explore historical asking prices by condition and production year, then compare three weekly forecast methods. |

### Price Lab

The [historical study](src/price_lab.py) uses 10,146 listings across 83 Rolex references. The public explorer shows 420 combinations across 78 references with five or more same-year training examples. The weekly analysis covers five references over nine weeks. Both experiments measure asking prices. All updates are manual. With the project database in place, run `python -m src.public_lab` to rebuild the aggregate data and `python -m src.portfolio` to render the site.

Everything runs in the browser using published summaries. The two 2026 snapshots measure asking prices. The historical condition analysis uses a separate 2023 archive. No affiliation with Rolex.

For a local preview, open `docs/index.html` or run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`. The built assets are checked in. To rebuild, see the [release guide](reports/06_release.md).


## Phase 5 · Rolex Market Atlas in Tableau Public

[Read the interactive lesson](reports/05_lesson.html) · [Build the dashboards](dashboard/README.md) · [Inspect the SQL](sql/04_tableau.sql) · [Review the workbook generator](src/tableau.py)

Hong Kong appears 6.75% above the US using all available Rolex reference medians on 13 December 2026. Comparing the same 49 references puts it 7.84% below. The median of the 49 individual percentage gaps is −13.63%. Explore this reversal in **01 Markets**, then open **02 References**, **03 Dealers** and **04 Condition** for separate questions about pricing, dealer activity and historical condition.

Open **docs/Rolex-Market-Atlas.twbx** locally in Tableau Public Desktop. The package includes four Hyper extracts. The unpacked TWB uses the adjacent Data directory. Only the reviewed release package is tracked. Regenerate the unpacked Hyper files locally before using the TWB. To generate them after building the Phase 2 database, use Python 3.12 with the project requirements installed.

```bash
source .venv/bin/activate
python -m src.tableau
python -m src.tableau_reader
python -m unittest discover -s tests
```

These commands regenerate the project-owned files. Save any manual Tableau edits under a different filename first. The Hyper process requires permission to open a local socket. To practise without rebuilding extracts, use the aggregate CSVs in [dashboard/Data](dashboard/Data/) with the [workshop](dashboard/README.md). [Abhimanyu Lakra on Tableau Public](https://public.tableau.com/app/profile/abhimanyu.lakra/vizzes). Review the data attribution and distribution notes below before sharing.

## Phase 4 · Statistical analysis and hypothesis testing

[Open the offline lesson](reports/04_lesson.html) · [Run the notebook](notebooks/04_statistical_analysis.ipynb) · [Read the findings](reports/04_findings.md) · [Inspect the statistical functions](src/inference.py)

Should a pricing desk add 10% for an unworn Rolex? The Unworn median was higher for 90 of 91 eligible references. Only 52 cleared 10%. Open the HTML file locally and switch between four thresholds in step 4 to see how changing the question changes the evidence.

Steps 1–4 work through an exact paired sign test. Steps 5–7 cover bootstrap intervals for references, individual listings and model families. Steps 8–10 compare a log regression with simple medians using held-out asking prices.

```bash
source .venv/bin/activate
python -m jupyter lab notebooks/04_statistical_analysis.ipynb
```

Run the cells in order on the Phase 2 database. Save the executed notebook and run `python -m src.lesson --phase 4` to rebuild the reader and six chart files. The examples, answer checks and annotations refer to the pinned inputs. Keep the original results for comparison when trying a new threshold or sample. All calculations are exploratory.

## Phase 3 · Exploratory data analysis

[Read the interactive lesson](reports/03_lesson.html) · [Run the notebook](notebooks/03_exploratory_analysis.ipynb) · [Read the dealer briefing](reports/03_findings.md) · [View seven charts](reports/figures/)

How much higher is the asking price of an unworn Rolex? In the 2023 archive, the difference ranges from 48.3% across the brand to 4.5% for one GMT reference. Explore the comparison groups, change the minimum sample rule in step 6 and investigate how the choice of basket can reverse a country ranking.

Open the saved HTML locally in a browser. It includes the charts, expandable code and a sample-size exercise that works offline. To run the analysis on the existing DuckDB file from the project folder, use the following commands.

```bash
source .venv/bin/activate
python -m jupyter lab notebooks/03_exploratory_analysis.ipynb
```

Run cells in order. Steps 1–4 cover chart choice, steps 5–7 examine comparison groups, and steps 8–10 cover associations, weekly movements and business interpretation. After saving a fully executed notebook, run `python -m src.lesson --phase 3` to regenerate the HTML and PNG files. The written findings, chart annotations and answer checks describe the original snapshots and settings. Revisit them after changing inputs or filters.

## Phase 2 · DuckDB and SQL

[Start the SQL notebook](notebooks/02_duckdb_and_sql.ipynb) · [Read offline](reports/02_lesson.html) · [Study the model](reports/model.md) · [Open the SQL workbook](sql/03_workbook.sql)

How many Hong Kong and US comparisons survive a same-date join? Use the prepared local database to investigate which keys and denominators change the answer. Work through steps 1–4 first. Run the setup cell once before using the SQL cells.

```bash
source .venv/bin/activate
python -m jupyter lab notebooks/02_duckdb_and_sql.ipynb
```

DuckDB 1.4.4 is installed in the project environment. The notebook opens `data/watch_market.duckdb` read-only. The 21 standalone queries work against the same database without Jupyter. The local database is generated and ignored by Git.

**Refresh** · Close the notebook connection using its last cell before running `python -m src.database`. This replaces the project-owned model and views from the current Parquet files. To rebuild the reading copy after saving an executed notebook, run `python -m src.lesson --phase 2`.

## Phase 1 · Data audit and cleaning

Which historical watch listings can we use for a fair asking-price comparison? Start with two Rolex GMT-Master II references. Then explore how the choice of watches changes the regional comparison.

[Guided notebook](notebooks/01_audit_and_cleaning.ipynb) · [Offline reading copy](reports/01_lesson.html) · [Audit and dictionary](reports/audit.md) · [Project roadmap](Watch-market-project-plan.md)

### First session

Open the reading copy in a browser or run the notebook in Jupyter. Work through steps 1–4, then pause. Explain why dropping rows missing `cond` would remove every Rolex and why replacing hidden prices with zero would change some brands more than others. Try the exercises before checking the saved results.

For the prepared local project, run this from the project folder. The existing virtual environment contains Python 3.12, JupyterLab and the analysis packages.

```bash
source .venv/bin/activate
python -m jupyter lab notebooks/01_audit_and_cleaning.ipynb
```

In VS Code, select the project's `.venv/bin/python` as the notebook kernel. Use Shift + Enter to run each cell. The notebook checks saved outputs without modifying the source CSVs.

## Reproduce from a fresh checkout

With Python 3.12 and curl available, run these commands from the repository root.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m src.download
python -m src.clean
python -m src.database
python -m src.tableau
python -m unittest discover -s tests -v
python -m jupyter lab notebooks/01_audit_and_cleaning.ipynb
```

The first download requires internet. Later runs reuse cached archives. Each CSV must match its SHA-256 digest in [the manifest](data/sources.json). If a check fails, inspect the version or local edits before replacing any raw files. The cleaning step regenerates Parquet and aggregate audit CSVs. The narrative and tests describe the pinned snapshots. Revisit them if upgrading the data.

To regenerate the browser lesson after editing the notebook, run every cell, save, and use `python -m src.lesson`. Review any new cell outputs before sharing.

## Project layout

| Path | Role |
|---|---|
| `data/archives`, `data/raw` | Local ZIPs and verified source CSVs |
| `data/processed` | Six separate Parquet tables for later SQL exploration |
| `data/review` | Row decisions and reference review queue |
| `src`, `tests` | Reproducible transformations and checks |
| `notebooks`, `reports` | Worked lesson, data dictionary and audit summaries |
| `sql` | Definitions for the model, views and practice queries |
| `dashboard`, `docs` | Tableau workbook, aggregate sources and tutorial, and the seven-page GitHub Pages portfolio |

## Credit and publication

- [Philmore Koung, Luxury Watch Listings](https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings), version 1, September 2023. The author describes free use under “Other”. Keep the original records and row-level extracts local pending clarification of redistribution rights.
- [Timepiece Hunter (timepiecehunter.com), Where used Rolex is cheapest](https://timepiecehunter.com/research/where-used-rolex-is-cheapest), November and December 2026 editions, [source revision](https://github.com/timepiecehunter/used-rolex-prices/tree/a0721b27f9f8c6a45bed5bbcda3a1460c5884eee). Tables combined by date, matched by reference and compared with the US.
- [SoldSignal](https://www.aiplannermail.com/free-resale-price-api/), [weekly archive](https://www.kaggle.com/datasets/malekoweis/soldsignal-weekly-resale-price-index), version 12. Filtered to watch rows from nine dated files and renamed fields.

The latter two datasets are credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain attribution and note any adaptations. Keep the historical listings separate from 2026 aggregates. Only reviewed, appropriately licensed outputs should be used for future public publishing.
