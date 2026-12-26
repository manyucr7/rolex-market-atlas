# Build the Rolex Market Atlas in Tableau Public

**Your task** · A buyer sees that Hong Kong looks more expensive than the US. Does that hold when the watches have identical reference codes? Give the buyer an answer, show the evidence, then let them challenge the comparison.

Open [Rolex-Market-Atlas.twbx](../docs/Rolex-Market-Atlas.twbx) in Tableau Public Desktop. It contains four local extracts. No sign-in is needed to read the package. Use the tabs along the bottom. For a clear view on a Mac, close Show Me with ⌘1 if open, then use Window → Presentation Mode (Option + Return). Press Escape to return to editing.

Use the finished workbook alongside a new practice workbook. In the finished copy, select a chart and use its **Go to Sheet** icon to inspect the shelves. The 21 supporting worksheets are hidden from the tab bar to keep navigation short. To expose them, right-click a dashboard tab and choose **Unhide All Sheets**. Work on a copy so the reference version stays intact.

## 1. Read the reversal before building

Choose **01 Markets**, **13 Dec 2026**, **Hong Kong**. Read all four tiles before touching a chart. Each answers a different question.

| Tile | Result | Interpretation |
|---|---:|---|
| All available | +6.75% | Compare the median of 49 Hong Kong reference medians with the median of all 145 US reference medians. The watch mix differs. |
| Matched baskets | −7.84% | Compare the two medians using the same 49 codes. The local midpoint is USD 15,110 and the US midpoint is USD 16,395. |
| Typical gap | −13.63% | Calculate local ÷ US − 1 for each code, then take the median of the 49 results. |
| Lower locally | 45 / 49 | Count matched codes with a strictly lower local asking median. Keep the denominator visible. |

**Predict before you click** · If you select GMT-Master II, should the overall median change? In this design the selection highlights five marks. The headline still describes the whole market. Change the date to November to change the population.

<!-- DEMO -->

**Check your answer** · November has 45 matches, 43 lower locally, with a typical gap of −13.43%. Two snapshots with different coverage are insufficient to establish a price trend. Return to December.

## 2. Connect the data at the right level

For practice choose **File → New**, then **Connect → Text file** and select **Data/Pairs.csv** from the dashboard folder. Open Sheet 1. Use **Data → New Data Source** for each additional CSV as you reach its lesson. Leave the four sources independent. The packaged workbook uses Hyper versions of the same summaries.

| File | What one row represents | Rows |
|---|---|---:|
| Pairs.csv | One date, local market and reference matched to the US | 1,300 |
| Explorer.csv | One date, selected reference and quoting country | 62 |
| Dealers.csv | One date and model family, with overlapping dealer groups in separate columns | 18 |
| Condition.csv | One historical reference under one minimum sample rule | 289 |

In the Data Source preview, set **Snapshot** and **Code** to String (Abc), including numeric-looking codes such as 124060. Keep them as discrete dimensions. Snapshot labels are formatted text so make this change before filtering. Treat Market, Family, Direction, Threshold, Benchmark and MinimumRows as dimensions wherever present. Check that price and rate columns are numeric.

Right-click Gap, AllGap, MatchedGap, TypicalGap and FamilyGap → **Default Properties → Number Format → Percentage**, two decimals. Rates in these files are already fractions. Format fields ending in USD as US currency with no decimals, and counts as whole numbers. A value of −0.1363 should display as −13.63%.

**Why no join?** A family has many references. Joining a family count to the reference rows and summing it would count that family repeatedly. The SQL also keeps markets with at least ten US matches in each snapshot, giving a stable 14-market menu. Other markets have insufficient consistent coverage for this view.

## 3. Make one pair of controls drive every Markets sheet

In the Data pane menu choose **Create Parameter**. Set the data type to String and allowable values to List. Use **Add values from** the field indicated below or type the exact values. Show both controls by right-clicking the parameters and choosing **Show Parameter**.

| Parameter name | Populate from | Current value |
|---|---|---|
| Pick date | Pairs → Snapshot | 13 Dec 2026 |
| Pick market | Pairs → Market | Hong Kong |

Create a calculated field named **KeepSelection** in Pairs. The names Pick date and Pick market are practice names. The finished control captions are Snapshot and Compare with US.

```
IF [Snapshot] = [Pick date] AND [Market] = [Pick market]
THEN "Show" ELSE "Hide" END
```

Drag KeepSelection to **Filters**, tick **Show** only. Right-click that filter → **Apply to Worksheets → All Using This Data Source**. If building by duplication, confirm each copy still has the filter. A parameter stores a choice. This calculation determines which records the choice retains. [Tableau's parameter guide](https://help.tableau.com/current/pro/desktop/en-us/parameters_create.htm) explains how to wire a control to a calculation.

**Checkpoint** · Put Code on Rows temporarily. With the December defaults, you should have 49 codes. If you see multiple markets in the data or 1,300 rows, check the filter before building any tiles. Remove Code again.

## 4. Build the four headline worksheets

1. Rename the sheet **Pairs AllGap**. Choose **Text** on the Marks card. Leave Rows and Columns empty.
2. Drag AllGap to Text. Open its pill menu and choose **Measure → Minimum**. Double-click Text to set a bold 22 pt value. Choose **Fit → Entire View**.
3. Drag LocalCodes and USCodes to Detail and change both to Minimum. Edit Tooltip and insert these fields with the Insert menu. Include which country supplies each count.
4. Duplicate three times. Replace the Text pill with MIN(MatchedGap), MIN(TypicalGap) and MIN(Matched). Clear the old Detail fields. On the last card add MIN(Cheaper) to Detail and insert it into the label before MIN(Matched), separated by a slash. Name each copy for its metric.

**Why Minimum?** The market summaries repeat on every matching row. For December Hong Kong, all 49 rows carry the same Matched value. SUM would report 2,401. MIN returns 49. This works only while a single date and market are selected. A useful independent check is COUNTD(Code).

Try rebuilding the two matched measures from scratch after the selection filter. Create each expression as its own calculated field. They should match the corresponding precomputed values.

```
// Ratio of the two matched medians
MEDIAN([LocalUSD]) / MEDIAN([USUSD]) - 1
```

```
// Median of individual relative gaps
MEDIAN([LocalUSD] / [USUSD] - 1)
```

The all-available calculation needs unmatched prices from the original country tables. Pairs alone cannot reconstruct that number. The SQL computes it before joining.

## 5. Make the scatterplot and family bars

Create two new worksheets using Pairs. Confirm KeepSelection is on both.

| Shelf | Price dispersion | Family gaps |
|---|---|---|
| Columns | MIN(USUSD) | MIN(FamilyGap) |
| Rows | MIN(Gap) | Family |
| Marks | Circle | Bar |
| Detail | Code, Family, MIN(LocalUSD), both listing counts and both source counts as MIN | MIN(FamilyN) |
| Colour | Direction | Teal |
| Label | Leave off to avoid overlap | MIN(FamilyGap) |
| Sort | Continuous axes | Family sorted by MIN(FamilyGap), ascending |

**Why a scatterplot?** The horizontal position shows how expensive a reference is in the US. The vertical position shows its percentage gap. Zero is price parity. Keeping the gap on the vertical axis makes a 10% difference comparable at different price levels. Set the zero line in Format → Lines. Use teal for Lower, amber for Higher. The position also communicates the direction without colour.

**Try breaking it** · Remove Code from Detail and temporarily remove the remaining detail fields. Tableau groups the remaining rows by colour. Restore the fields and check the status bar for 49 marks. Detail controls what a mark represents.

For each tooltip, use **Marks → Tooltip → Insert**. Put the family and reference on the first line, then the local and US prices, listing and source counts, and the gap. For 126710BLRO expect USD 22,656 locally and USD 26,435 in the US, a −14.30% gap. The local sample has 12 listings from four sources.

**Why a sorted bar chart?** It compares the typical percentage gap across families on a common scale. FamilyGap is already the median within date, market and family. Inspect FamilyN before interpreting a large gap. A single-reference family offers little evidence about its wider range.

## 6. Assemble the canvas

Choose **Dashboard → New Dashboard**, then **Size → Fixed size → Custom**, 1080 × 710 px. The supplied workbook uses floating objects with exact positions. For your first rebuild you can also use horizontal containers inside one vertical container. [Tableau's layout guide](https://help.tableau.com/current/pro/desktop/en-us/dashboards_organize_floatingandtiled.htm) covers both methods.

| Area | Position and size in pixels | Design purpose |
|---|---|---|
| Header | x 0, y 0, 1080 × 76 | Lead with a business question. Use a small section label above it. |
| Controls | x 26 and 251, y 84, 210 × 52 each | Place scope beside the question. Put one interpretation hint to their right. |
| Four KPI cards | x 26, 286, 546, 806, y 151, 248 × 93 | Read the comparison in order. Give the typical gap the strongest colour. |
| Left chart panel | x 26, y 260, 574 × 397 | Give the individual marks more space. |
| Right chart panel | x 612, y 260, 442 × 397 | Put the grouped explanation beside the evidence. |
| Footer | x 23, y 676, 1040 × 23 | Credit the source and author. Identify the period. |

Drag worksheets from the Sheets list, hide their default titles and use dashboard text objects for headings and short instructions. For floating objects use the **Layout** pane to enter X, Y, W and H. Set each chart to **Entire View**. Keep text and controls above any background objects in the floating order.

Use dark ink #142F35, paper #F5F4EE, white chart areas, teal #08776E and amber #AC671D. Use 21 pt for the question, 13 pt for panel headings and 9–10 pt for notes. Keep gridlines light. A map would give geography more prominence than the size of the gap. A line between two snapshots would suggest more history than we have.

## 7. Add an interaction that preserves the comparison

In **Dashboard → Actions → Add Action → Highlight**, name the action **Highlight by Family**.

1. Select Price dispersion and Family gaps as source and target sheets. Exclude all four KPI sheets.
2. Set **Run action on → Select**. Choose **Selected Fields → Family**. Ensure Family is present on both worksheets.
3. Click the GMT-Master II bar. The five matching reference dots should stand out, while all other dots remain as context. Click empty chart space to clear.
4. Compare that with changing the date. The parameter changes the actual data subset. The highlight leaves the 49-code denominator intact.

Use [Tableau's highlight actions](https://help.tableau.com/current/pro/desktop/en-us/actions_highlight.htm) when a reader needs context. A filter action would remove non-matching rows. If you add a family filter later, recompute any affected metrics from the filtered pairs and label the scope clearly.

## 8. Build the reference explorer

Use Explorer as a new source. Create a string list parameter **Pick code** from Code, default 126710BLRO. The other choices are 126710BLNR, 124060 and 116500LN. Reuse Pick date. Create KeepSelection in Explorer and filter to Show on all Explorer sheets.

```
IF [Snapshot] = [Pick date] AND [Code] = [Pick code]
THEN "Show" ELSE "Hide" END
```

- Duplicate the four-card design using MIN(LowUSD), MIN(HighUSD), MIN(SpreadUSD) and MIN(Markets).
- **Asking prices** uses Market on Rows, MIN(PriceUSD) on Columns, horizontal bars and Benchmark on Colour. Make US amber. Sort Market by MIN(PriceUSD) ascending.
- **Listing coverage** uses Market on Rows and MIN(Listings) on Columns. Keep the same price order using Sort by Field → PriceUSD → Minimum. Matching row order makes the views easy to scan.
- Add Code, Family and the missing measures to Detail for tooltips. Use a Select highlight between the two panels on Market. A missing country has insufficient coverage. Never insert a zero price.

**Practice** · In December, 126710BLRO has nine markets from Taiwan at USD 21,786 to the US at USD 26,435. The spread is USD 4,649. Switch to 124060. Expect eight markets and a USD 2,790 spread. The spread alone says nothing about an achievable profit.

## 9. Build dealer activity and historical condition

### 03 Dealers

Filter Dealers with a calculated field using only Snapshot = Pick date. Keep the True result. Use three side-by-side horizontal bar charts. Put Family on Rows in identical alphabetical order. Use MIN(WideRate), MIN(StrictRate) and MIN(Days) on Columns respectively. Give the first two a common 0–60% axis. Give days its own scale. Add the corresponding counts from WideSold and WideN, StrictSold and StrictN, or ActiveN to the tooltips. Highlight by Family across all three charts.

**Check** · December GMT-Master II shows 96 of 358 marked sold within 14 days in the wider group (26.82%) and 93 of 279 in the stricter group (33.33%). Active stock has a median age of 79 days across 484 listings. These groups overlap. Dealer status alone cannot verify a completed sale. The age of active inventory measures a different population from the followed listings.

### 04 Condition

Use Condition only. Create a parameter **Pick minimum** from MinimumRows. Set its current value to 20 per condition. Filter with [MinimumRows] = [Pick minimum] and keep True. Each code can appear under different sample rules, so enforce exactly one. No 2026 parameter belongs here.

- Use MIN of Eligible, Positive, TypicalPremium and OverTen on four text sheets.
- Plot MIN(GoodUSD) on Columns against MIN(Premium) on Rows with circles. Add Code to Detail, Threshold to Colour and both counts and UnwornUSD to the tooltip. Teal means over 10%. Amber means at or below.
- Build the ranking with Code on Rows, MIN(Premium) on Columns and Label, descending. Filter only this worksheet using [Position] <= 10 as a Boolean dimension. Highlight the matching dot by Code.
- Change the minimum from 20 to 30. The typical gap moves from 11.55% across 91 codes to 10.63% across 71. At 10 per group the sample expands to 127 codes with a 12.89% typical gap.

**Why no fixed confidence band?** Our Phase 4 interval of 8.69% to 13.04% belongs to the original 20-row basket. It would be misleading to carry it across every sample rule. The historical archive is a 2023 release with unknown observation dates. Condition differences are descriptive associations.

## 10. Test like a reader and save locally

- Verify the default 49 matches and three percentage tiles. Switch the country and check that all six Markets sheets change together.
- Change Snapshot in Markets. Check that References and Dealers inherit it. Condition should keep its own minimum. Check both the November and December values.
- Select a bar, inspect the linked marks and clear it by clicking blank space. Read every tooltip for units, source counts and unexpected sums.
- Restore December 13, Hong Kong, 126710BLRO and 20 per condition. Return to Markets. If Show Me covers the right side, collapse it. Check **Device Preview** before sharing. Compare the desktop and scrolling Phone layouts. Check all labels and confirm that a phone tap still highlights the correct marks.
- Use **File → Save As** for a local practice copy. Keep the original TWBX as your answer key. The cloud save button is a publishing action.

[Abhimanyu Lakra's Tableau Public profile](https://public.tableau.com/app/profile/abhimanyu.lakra/vizzes) is the destination for the Tableau edition. Nothing in the local build uploads a workbook. Review source permissions, mobile layout, attribution and all four extracts before public release. A public workbook and its data can be accessible to anyone. See [Tableau Public FAQ](https://help.tableau.com/current/pro/desktop/en-us/public_faq.htm) and [Tableau's publishing instructions](https://help.tableau.com/current/pro/desktop/en-us/publish_workbooks_tableaupublic.htm).

### Data and attribution

Regional prices and dealer measures adapt [Timepiece Hunter](https://timepiecehunter.com) [November and December 2026 snapshots](https://github.com/timepiecehunter/used-rolex-prices/tree/a0721b27f9f8c6a45bed5bbcda3a1460c5884eee), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We matched codes by date, selected coverage, calculated ratios and summarised overlapping groups separately. Historical aggregates use [Philmore Koung's Luxury Watch Listings](https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings), September 2023 release, USD assumed. No individual historical listings are packaged. Prices throughout the workbook are asks.
