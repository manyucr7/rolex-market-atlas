# Phase 6 · From workbook to public portfolio

[Open the site](https://manyucr7.github.io/rolex-market-atlas/) · [Open Tableau Public](https://public.tableau.com/app/profile/abhimanyu.lakra/viz/Rolex-Market-Atlas/01Markets) · [Get the packaged workbook](../docs/Rolex-Market-Atlas.twbx) · [Return to the Tableau workshop](../dashboard/README.md)

## 1. Test the story before styling it

Open **01 Markets** with Hong Kong and 13 Dec 2026 selected. Read the tiles left to right. All prices are asking prices in USD.

| Calculation | Check | What changes? |
|---|---|---|
| Median of all available reference medians in each market | 15,110 ÷ 14,155 − 1 = +6.75% | The US has 145 codes and Hong Kong has 49. |
| Median on each side after matching date and reference | 15,110 ÷ 16,395 − 1 = −7.84% | Both sides contain exactly the same 49 codes. |
| Median of individual relative differences | −13.63% | Each pair contributes one percentage. |
| Count below zero | 45 of 49 | This shows how broadly the pattern holds. |

Ask which step changed the conclusion. The US midpoint rose when we restricted the basket. No price had to change. Condition, year, taxes, accessories and dealer selection can still differ. The result cannot establish a saving on a completed purchase.

**Exercise** · Switch to the United Kingdom. Expect +9.88%, −13.89%, −8.02% and 51 of 66. Highlight one family. The title and the tiles should continue describing the whole selected basket. Change the snapshot and look for a different set of pairs. We require at least ten matched codes at both dates to include a market. Two snapshots cannot establish a trend.

## 2. Refine the Tableau edition

1. Work from a copy of the TWBX. Right-click the first dashboard tab and choose **Unhide All Sheets** to inspect the calculations. The build guide explains how to reproduce all 21 sheets.
2. On the fourth card, put both Cheaper and Matched on Text and format the label as `MIN(Cheaper) / MIN(Matched)` with the slash typed between the inserted fields. The counts repeat on every row of a selected basket. Summing would multiply the counts. Keep both market and date controls single-select. The first published draft showed only “/ 49” because Cheaper was on Detail. Inspect the actual rendered card after publishing, even if the SQL tests pass.
3. Open **Dashboard → Actions**. Use Highlight for the family comparison. A filter action would remove context. Check that selecting and clearing a mark leaves the headline counts intact.
4. Open **Device Preview** for all four dashboards. On Phone check the two-column cards, scroll through the stacked charts, tap a mark and inspect the source note. Compare with the desktop layout. See [Tableau device layouts](https://help.tableau.com/current/pro/desktop/en-us/dashboards_dsd_create.htm).
5. Restore Hong Kong, December, 126710BLRO and 20 per condition. Hide the supporting sheets and return to Markets. The published package should contain exactly the four approved aggregate extracts and the TWB.

## 3. Publish the Tableau view

Open the reviewed package in Tableau Public Desktop. Select **File → Save to Tableau Public** or **Save to Tableau Public As** for a new copy. Sign in to the intended profile and use **Rolex Market Atlas**. Check for an existing workbook before saving. A public view can expose its underlying extracts. [Tableau publishing guide](https://help.tableau.com/current/pro/desktop/en-us/publish_workbooks_tableaupublic.htm)

In the web view enable **Settings → Show Sheets** to expose all four dashboard tabs. Use **Edit Details**, add the portfolio URL and data credits, and check tab navigation. Suggested description follows.

> Hong Kong looks pricier than the US until we match 49 Rolex references. Explore asking prices, dealer activity and condition. Adapted from Timepiece Hunter (CC BY 4.0) and Philmore Koung. #DataAnalytics #Watches

Copy the **Share** link to the first dashboard. Check it signed out. Use the verified `https://public.tableau.com/views/.../...` address without query parameters for `viewURL` in [site.js](../docs/assets/site.js). The homepage loads the embedded dashboard on demand. It requests the Phone layout when the container is narrower than the 1,080 px desktop view. This also handles narrow windows on desktop browsers. Visitors can also use the browser analysis and the TWBX download independently.

## 4. Build the web edition

The [SQL](../sql/04_tableau.sql) feeds four summaries into Tableau and the website. Each control acts on a specific table. Markets uses matched pairs, References uses country quotes, Dealers uses overlapping dealer samples and Condition uses one row per reference and sample rule.

The site runs without a database server. From a clean checkout you can preview the committed assets immediately. For a rebuild with the pinned data, follow the [Phase 1 setup](../README.md) through the database build first.

```bash
python -m src.tableau
python -m src.tableau_reader
python -m src.portfolio
npm ci --prefix web
npm run build --prefix web
python -m unittest discover -s tests
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Visit http://127.0.0.1:8000/ and try all six pages. The [studio source](../web/collector.js) uses Three.js to illustrate five watches. Compare two references, isolate a component and switch bands independently. The drawings simplify the mechanics. Run `python -m src.studio_catalog` after building the pinned DuckDB database to regenerate the grouped historical catalogue.

**Exercise** · In References compare Taiwan with the US for 126710BLRO in December. Increase extra costs above 21.34%. The quote advantage should disappear. In Condition keep 20 per group, move the threshold from 0% to 10% and compare 90/91 with 52/91. The exact sign test at 10% gives a two-sided p-value of about 0.208. That is weak evidence for a systematic difference from 10%. It does not establish a universal adjustment.

## 5. Release through GitHub

Review `git status --short` and `git diff --cached --stat`. Stage reviewed paths explicitly. Inspect notebook outputs and package contents. Leave source listings, databases, local backups, personal paths and secrets out of Git. Review any new data sources separately before publishing.

Push the reviewed commit to `main`. Under **Settings → Pages**, select **Deploy from a branch**, **main**, **/docs**, then **Save**. Only the web assets under that directory are served as the website. All tracked repository files are publicly readable. See [GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## 6. Verify the release

Check the Pages deployment for the pushed commit. Open the project URL, navigate from a nested page, test the menu at phone width and download the TWBX. Compare its contents to the reviewed package. Run the UK and condition exercises again. Whenever you update a source, rebuild both editions together and revisit the written numbers, tests and data attribution.
