# Phase 1 audit · Watch asking prices

[Source versions and credit](../README.md#credit-and-publication) · [Counts by brand](by_brand.csv) · [Row decisions](row_counts.csv) · [Python rules](../src/clean.py)

## What the 2023 archive supports

**124,042 listing records** pass the initial screen across five brands. This is 84.2% of the five-brand sample. Counts describe records. The number of distinct physical watches remains unknown.

| Decision in order | Rows removed or deferred | Rows remaining |
|---|---:|---:|
| Read CSV using a parser that handles quoted line breaks | — | 284,491 |
| Select Rolex, Omega, Tudor, Patek Philippe and Audemars Piguet | 137,206 | 147,285 |
| Require a positive advertised price | 8,353 | 138,932 |
| Require a nonblank reference | 13,540 | 125,392 |
| Defer suspicious reference strings | 1,350 | 124,042 |

**Reconciliation.** In the five-brand cohort, 8,207 prices were withheld and 146 were blank. Of 14,210 blank references, 670 already failed the price check. Counting those twice would understate the available sample. Every original record has a primary decision in `data/review/row_decisions.parquet`. Additional flags apply within the five brands only.

**Condition.** Combining `cond` and `condition` recovered 71,569 values and left 2,441 unknowns in the five-brand cohort before filtering for price and reference. There were no conflicts. A condition-based comparison explicitly selects a reported category. No category is imputed. All 72,484 Rolex titles were blank, making title-based completeness estimates unreliable.

**Selection bias.** Among Patek Philippe records, 1,748 of 12,397 prices were withheld, compared with 608 of 39,631 for Omega. Displayed-price comparisons describe disclosed asks. There is no way to infer the direction of missing-price bias solely from these counts.

**Repeat sensitivity.** The 125,392 preliminary records contained 5,913 copies after the first exact match, dropping to 5,900 in the screened sample. Retaining all copies gives median asks of $22,133 versus $19,126.50 for 126710BLRO and 126710BLNR in “Very good” condition (164 and 162 rows). Collapsing copies gives $22,098 versus $19,095 (144 and 153 rows). The gap changes from +15.72% to +15.73%. This is a descriptive association for a particular pair of references. It cannot establish a causal effect, resale profits or current values.

## Reading the local Parquet files

| File under data/processed | Rows | One row and its key |
|---|---:|---|
| listings | 124,042 | Historical listing record, identified by source_row within the pinned file |
| reference_country_prices | 1,712 | Snapshot date, seller country code and Rolex reference |
| country_summary | 60 | Snapshot date and seller country code |
| stock_age_by_model | 29 | Snapshot date and model family, including a separate total |
| sell_through_new_listings | 40 | Snapshot date, model family and dealer source set |
| weekly_watches | 81 | ISO week and item slug |

### Listings dictionary

| Field | Meaning and decision |
|---|---|
| source_row | One-based parsed record number. The original exported index has only 72,585 distinct values across the entire archive. |
| brand, model, name, sex | Supplier labels. Unknown source text may be an empty string. |
| ask_usd, price_raw, price_status | Dollar sign interpreted as USD. The file lacks a second currency field. Preserve source text. Excluded price statuses are available in the ledger. |
| reference_raw, reference | Uppercase with whitespace removed. Punctuation and suffixes remain. Always group by brand as well. |
| reference_blank, reference_review | Route nonblank strings without digits, with unsupported punctuation or initial characters, over 30 compact characters or over three separated parts to review. The screen can defer valid codes and admit some descriptions. |
| cond_raw, condition_raw, condition, condition_conflict | First populated condition after trimming. Conflicts remain missing. |
| year_raw, production_year, year_approximate, year_review | Accept one four-digit year from 1800 through the 2023 release year, optionally approximate. Keep unknown, multi-year or implausible values unresolved. |
| size_raw, case_mm, size_review | Accept one explicit millimetre measurement from 10 through 70, allowing a decimal comma. Leave multi-dimensional and other ambiguous values unresolved. |
| movement, case_material, bracelet_material | Original mvmt, casem and bracem labels. Missing text is unfilled. |
| repeat_after_first | True for each later copy of the same 13 original attributes, excluding the exported index. Retain for sensitivity tests. |
| peer_rows, price_review | Number of screened rows per brand and reference. Flag asks beyond Q1 − 1.5 IQR or Q3 + 1.5 IQR. With fewer than 20 peers including the row itself, or zero spread, leave unassessed. Of 124,042 rows, 3,168 were flagged, 80,241 inside the fences and 40,633 unassessed. No automatic price deletions. |
| decision | Primary row classification. Only eligible records enter listings. |

The reference, year, size and peer-count thresholds are provisional choices. Review `data/review/references.parquet` before expanding to broad reference rankings. Preserve the raw code and evidence for each manual mapping.

### Independent 2026 checks

- **Timepiece Hunter.** Validate the four table keys separately. Check positive prices, source counts, ranking availability, quartile order, cumulative sale counts and rounded percentages. Keep the 28 unranked country gaps missing. “All models” overlaps the family rows. The stricter dealer set is a subset of the wider one. Snapshot cohorts can overlap. Dealer-marked sold status and age of active inventory answer different questions.
- **SoldSignal.** Nine dated CSVs contain 529 product rows before watch filtering. The latest export exactly duplicates week 52 and is omitted. All 81 selected rows are ASK observations. Nine series cover nine weeks. Retain the UTC update, sample size and source quality flags. There is no weekly watch retail value in this snapshot.
- **Joining.** Match country prices on the same snapshot and exact reference. Keep the price panels separate from the 2023 records, which have no observation dates, and from the model-level dealer tables. A repeated worldwide median is a benchmark, never an additive total.
