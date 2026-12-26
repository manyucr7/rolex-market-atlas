# What a dealer should compare before quoting a Rolex

I’d start with the reference number before quoting a watch. A single adjustment for condition across Rolex would greatly overstate the gap observed for the GMT-Master II “Pepsi” in the historical archive.

## 1. Why I started with the Pepsi

The median ask for an Unworn 126710BLRO was **$23,135** across 133 records. The Very good median was **$22,133** across 164. That is a **$1,002 difference, or 4.53%**. For watches with a reported, non-approximate 2022 production year, the difference was $125 across 41 and 19 records. Only two production years had at least ten rows per condition.

![Unworn versus Very good asking prices for different groups](figures/04_condition.png)

A comparison of all Unworn and Very good Rolex records gives a 48.3% difference. The two groups contain different mixes of models and production years. Requiring 20 records per condition within each reference leaves 91 shared codes. The pooled gap becomes 14.7%. Giving each code one vote instead produces an 11.6% median individual gap. Altering the minimum to 10 or 30 gives typical gaps of 12.9% and 10.6% respectively.

I’d quote both medians with the sample sizes. The year filter leaves just 19 watches on one side. Dial variants, papers and negotiated prices could explain part of that gap.

## 2. How I compared countries

For 13 December 2026, comparing each market with its own US overlap gives a UK gap of −13.9% (66 codes) and Hong Kong gap of −7.8% (49 codes). These percentages have different US baselines. With the same 28 codes across all four markets, the order changes.

| Seller market | Midpoint of 28 reference medians | Gap to the same US basket |
|---|---:|---:|
| Hong Kong | $17,314.50 | −9.63% |
| United Kingdom | $17,729.00 | −7.46% |
| Japan | $18,109.00 | −5.48% |
| United States | $19,159.00 | 0.00% |

I’d compare the same references across all four countries before choosing a market. Then I’d check the specific watch and how much of the gap might disappear once I include extra costs.

## 3. What the dealer sample told me

Across 13 Rolex model families, the linear correlation of family price benchmarks with the wider dealer group's 14-day marked-sold rate was −0.38. Omitting Day-Date alone gave −0.06. The rank correlation across all 13 was −0.04. The weak and sensitive association makes family price a poor standalone basis for setting inventory targets.

I kept the counts next to the rates. In December dealers marked 113 of 389 Submariners and 64 of 403 Daytonas sold within 14 days in the wider sample. I can’t verify the final sale from a dealer flag.

## 4. What happened over nine weeks

The Pepsi's published weekly ask moved from $27,997 to $25,395 over eight intervals (−9.29%). By 7 December it had returned to within 0.17% of its starting value. The last two weeks account for most of the net change.

I kept the path and the weekly counts in [Price Lab](https://manyucr7.github.io/rolex-market-atlas/price-lab.html#weekly). The 30–36 listings behind each Pepsi median may vary. I’d need more than nine weeks to look for seasonality.

## Evidence

[Executable analysis](../notebooks/03_exploratory_analysis.ipynb) · [Audit](audit.md) · [Model](model.md)

Historical comparisons use [Philmore Koung's 2023 archive](https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings), treating displayed dollar amounts as USD. Regional and dealer calculations adapt [Timepiece Hunter (timepiecehunter.com), December 2026](https://github.com/timepiecehunter/used-rolex-prices). Weekly changes adapt [SoldSignal](https://www.aiplannermail.com/free-resale-price-api/), 2026-W44 through W52. The latter two datasets are attributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No continuous price series joins these sources.
