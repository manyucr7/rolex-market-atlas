# Should the dashboard add 10% for an unworn Rolex?

**I’d use the median asking price for the selected reference and condition and show the counts.** Condition consistently separates asking prices in this archive. A single percentage would hide how much the gap varies from one reference to another.

[Analysis](04_lesson.html) · [My notebook](../notebooks/04_statistical_analysis.ipynb)

## How strong is the case for a premium?

I used 21,188 of 45,495 historical Rolex records labelled Unworn or Very good. Each of the 91 eligible references had at least 20 records per condition. I divided its Unworn median by its Very good median, subtracted one and expressed the result as a percentage. Each reference counts once.

| Exploratory question | Above | Below | Exact two-sided p |
|---|---:|---:|---:|
| Is either direction more common around zero? | 90 | 1 | 7.43 × 10⁻²⁶ |
| Is either direction more common around 10%? | 52 | 39 | 0.208 |

Neither comparison had ties. The sign test assumes independent, equally likely directions under the null. It gives strong evidence of a positive direction under those assumptions. For the illustrative 10% threshold, an imbalance at least this large occurs about once in five under equal odds. At a 5% level I cannot distinguish this result from equal odds.

![Ordered gaps by reference](figures/p4_01_gaps.png)

The median gap was **11.55%**. The middle half of observed gaps ran from 6.43% to 17.72%. To assess how much the median moves as the reference mix changes, I resampled 91 codes with replacement 20,000 times using seed 42. The middle 95% of simulated medians fell between **8.69% and 13.04%**. This range holds individual code estimates fixed. Raising the minimum to 30 per condition left 71 codes with a median gap of 10.63%. Collapsing flagged repeats at the original minimum left 86 codes and a 10.69% gap.

## One reference changes the recommendation

For GMT-Master II 126710BLRO, the all-years gap was **4.53%**. The Unworn median was $23,135 across 133 records and the Very good median was $22,133 across 164. Resampling records separately within each group produced a 95% range from 2.29% to 6.40%. Applying a 10% uplift to the Very good median would put the estimate about $1,211 above the observed Unworn median.

For reported production year 2022 alone, just 41 and 19 records remained. This illustrative subgroup falls below my usual minimum on one side. Its gap was 0.56% with a range from −4.59% to +7.83%. The direction remains uncertain in this slice.

![Pepsi comparison by sample](figures/p4_04_pepsi.png)

## Which method estimates unseen asks best?

I restricted the model to recorded, non-approximate 2018–2023 production years. I removed flagged repeats and collapsed identical reference, condition, year and ask combinations, which may also merge distinct watches. Requiring ten examples per condition left 10,146 records across 83 codes. A log regression with reference intercepts and a common year slope estimated a 6.38% higher geometric asking-price level for Unworn at a fixed code and year. That association uses a different sample, weighting and model from the 11.55% median gap.

| Five-fold predictions for known codes | Mean absolute error | Median absolute error | 90th percentile absolute error |
|---|---:|---:|---:|
| Reference median | $3,021 | $1,401 | $6,053 |
| Reference and condition median | **$2,956** | **$1,362** | **$6,008** |
| Log regression | $3,013 | $1,463 | $6,097 |

The reference-and-condition median had the smallest average dollar miss in every fold. Its overall improvement over reference alone was modest at 2.16%. Rows from related sellers or watches may span folds. These results assess known references within the historical archive. A forecast would require a fresh, dated evaluation sample.

The [Price Lab](https://manyucr7.github.io/rolex-market-atlas/price-lab.html) uses a separate evaluation. Here I used five folds across all 10,146 listings. In Phase 7 I held out calibration and test data, tested a fourth model and compared four folds on the remaining 7,100 rows. I report the results separately because they use different splits.

## A separate comparison for the regional dashboard

On December 13, 2026, Hong Kong asking prices were lower for 45 of 49 matched references. The median paired gap was **−13.63%**. Dividing the two basket medians instead yielded −7.84%. The paired calculation answers the same-reference question.

Resampling codes yielded a 95% range of −17.22% to −11.19%. Resampling the 13 whole families gave −15.07% to −12.23%. Requiring three sources per country left 40 codes with a −13.50% median. November also showed lower prices for 43 of 45 codes. Keep dates separate because references recur. Check condition, taxes and fees before interpreting any purchasing advantage.

## Scope and credit

The tests were chosen after exploration. Shared dealers and related models can violate independence. The resampling ranges describe sensitivity within selected data. They cannot correct coverage bias. All figures describe asking prices, with USD assumed for the historical archive. Sale prices and causal impacts remain unknown.

Historical estimates use [Philmore Koung's Luxury Watch Listings](https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings), released September 2023. Regional estimates adapt [Timepiece Hunter's November and December 2026 data](https://github.com/timepiecehunter/used-rolex-prices/tree/a0721b27f9f8c6a45bed5bbcda3a1460c5884eee) ([timepiecehunter.com](https://timepiecehunter.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) by matching references, computing relative gaps and resampling.
