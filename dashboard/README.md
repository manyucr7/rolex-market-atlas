# Phase 5 · Rolex Market Atlas in Tableau

[Tableau Public](https://public.tableau.com/app/profile/abhimanyu.lakra/viz/Rolex-Market-Atlas/01Markets) · [Packaged workbook](../docs/Rolex-Market-Atlas.twbx)

## 1. The comparison I wanted to explain

Hong Kong looked more expensive overall, even though most of the watches I could match were cheaper there. I put the two calculations side by side in **01 Markets** so I could see why.

| Hong Kong against the US on 13 December 2026 | What I measured |
|---|---|
| +6.75% | I compared the median of 49 reference prices in Hong Kong with the median of 145 in the US. |
| −7.84% | I kept the same 49 references on both sides. The Hong Kong median stayed at $15,110. The US median rose from $14,155 to $16,395. |
| −13.63% | I calculated a percentage difference for each pair first, then took the median of those 49 percentages. |
| 45 of 49 | I counted how many shared references had a lower asking price in Hong Kong. |

<!-- DEMO -->

In November, 43 of 45 matches were lower in Hong Kong. I measured a typical gap of −13.43%. The set of watches changed between dates, so I treated these as two snapshots.

## 2. Why I kept four extracts

I used DuckDB to prepare four tables and packaged them as Hyper extracts. Their rows represent different things. If I attached each dealer count to every watch in its family, I’d count the same inventory several times.

| Source | One row | Rows |
|---|---|---:|
| [Pairs](Data/Pairs.csv) | A reference shared by a market and the US on one date | 1,300 |
| [Explorer](Data/Explorer.csv) | One reference in one country on one date | 62 |
| [Dealers](Data/Dealers.csv) | One family and date with both dealer samples side by side | 18 |
| [Condition](Data/Condition.csv) | One historical reference and minimum listing requirement | 289 |

## 3. What changes with the filters

I kept the reference numbers as text, even when they look numeric. I used the date and market controls together so all six Markets sheets use the same set of records. I included markets with at least ten US matches on each date. That gave me 14 markets to compare.

## 4. A check that caught a counting problem

The number of matches repeats on every row in a market. Summing 49 across 49 rows would give me 2,401. I used `MIN(Matched)` within a single market and date. I put `MIN(Cheaper)` alongside it so the reader can see the denominator.

## 5. Why I chose a scatterplot

I wanted to see whether the size of the gap depended on price. Each dot represents one reference. I put the US median on the horizontal axis and the percentage difference on the vertical axis. A watch below zero had a lower median in the selected market.

## 6. How I arranged the dashboard

I put the four measures above the charts so the first screen answers the country question. The family bars summarise the dots. I kept the listing and source counts in the tooltips so I can check how much evidence sits behind a particular quote.

## 7. Why a family selection highlights the dots

Selecting GMT-Master II in the December Hong Kong comparison highlights five watches. I wanted to see those five in the context of the other 44, so I used a highlight action. The country figures stay in place.

## 8. Following one watch across countries

In **02 References** I narrowed the comparison to four references. I used 126710BLRO as the starting point. The December Taiwan median was $21,786 across ten listings from four sources. The US median was $26,435. I carried that example into [Watch Library](https://manyucr7.github.io/rolex-market-atlas/references.html?code=126710BLRO), where I can add hypothetical costs.

## 9. Two questions that needed their own dashboards

In **03 Dealers** I compared the share of listings marked sold within 14 days. For the GMT-Master II in December, 27 eligible dealers marked 96 of 358 new listings sold. The 19 dealers who regularly reported sales accounted for 93 of those sale labels across 279 listings. Tableau calls these two views “Wider sample” and “Stricter sample”. I treated a dealer’s status change as a signal, since I don’t know the final selling price.

In **04 Condition** I used the 2023 archive. With at least 20 listings per condition, 90 of 91 references had a higher unworn median. Only 52 exceeded a 10% gap. I added the sample-size control so I could check whether my conclusion depended on that cutoff.

## 10. What I checked before publishing

I compared the dashboard totals with the SQL output, checked the highlight action, and built phone layouts from the same worksheets. I packaged the four extracts in one workbook. I kept the 21 supporting worksheets off the tab bar so the four dashboards are easy to find.

[How I published the project](../reports/06_release.md) · [Data sources and attribution](../README.md#credit-and-publication)
