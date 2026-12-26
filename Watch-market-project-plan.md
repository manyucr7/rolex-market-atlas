# Luxury Watch Market Analytics

## First case study · Does the same Rolex cost less in Hong Kong?

I started with a question I’d ask before buying a watch. If I saw a lower asking price abroad, how much of that difference would survive a comparison of the same references?

## Evidence from the pilot

I recalculated these results from the November and December 2026 editions of [Timepiece Hunter’s public tables](https://github.com/timepiecehunter/used-rolex-prices). Each input price is the median USD asking price for one reference in one seller country on the snapshot date. Each reference receives one vote, regardless of how many listings it has.

| Snapshot | Available references, HK / US | Gap using all available references | Shared references | Gap using only shared references | HK lower |
|---|---:|---:|---:|---:|---:|
| 10 Nov 2026 | 46 / 134 | +9.0% | 45 | −11.3% | 43 of 45 |
| 13 Dec 2026 | 49 / 145 | +6.7% | 49 | −7.8% | 45 of 49 |

In December, all 49 eligible Hong Kong references also appeared in the US. Holding that set fixed left the Hong Kong median at $15,110 and moved the US median from $14,155 to $16,395. This explains the reversal without changing a single asking price. The two snapshots may contain many of the same watches, so the second observation is a consistency check.

The **ratio of the two medians** answers how the midpoint of each basket compares. The **median of the individual reference gaps** answers how much lower or higher a typical matched reference was. For December these are −7.8% and −13.6% respectively. I used the first figure to show what matching changed and the second for a typical watch. Requiring at least two sources on each side leaves 47 pairs and the latter estimate still rounds to −13.6%.

One concrete example is GMT-Master II 126710BLRO. The Hong Kong median was $22,656 from 12 listings across four sources. The US median was $26,435 from 16 listings across seven sources. The difference of $3,779 is a gross asking-price gap. Individual configurations, condition, dealer mix, taxes and fees can differ.

## How the project developed

| Phase | What I did |
|---|---|
| 1 · [Audit](reports/audit.md) | I checked withheld prices, incomplete conditions and repeated listings. |
| 2 · [Data model](reports/model.md) | I separated each kind of observation in DuckDB. |
| 3 · [Exploration](reports/03_findings.md) | I changed the watch mix and compared the rankings. |
| 4 · [Statistics](reports/04_findings.md) | I tested how often the unworn gap cleared 10%. |
| 5 · [Tableau](dashboard/README.md) | I built four dashboards with a consistent set of controls. |
| 6 · [Publication](reports/06_release.md) | I published the workbook and the website. |
| 7 · [Price Lab](https://manyucr7.github.io/rolex-market-atlas/price-lab.html) | I measured how far my estimates missed the actual asking prices. |

## What I’d want to know next

I’d like to compare the same dial, bracelet, condition and documentation across markets. I’d also want a reliable listing date and a verified sale price. That would let me check how much buyers actually paid relative to the advertised price.

[My source files and attribution](README.md#credit-and-publication) · [Timepiece Hunter country data](https://timepiecehunter.com/research/where-used-rolex-is-cheapest) adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
