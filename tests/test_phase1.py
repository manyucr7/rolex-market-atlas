"""Run with python -m unittest discover -s tests after building the data."""
import unittest
import pandas as pd
from src import clean
from src.download import DATA, verify_raw


class CleaningTests(unittest.TestCase):
    def test_price_format(self):
        raw = pd.Series(["$12,500", "$0", "Price on request", "", "$1,25", "€50", "$99"])
        amount, status = clean.parse_price(raw)
        self.assertEqual(amount.dropna().tolist(), [12500, 99])
        self.assertEqual(status.tolist(), ["priced", "nonpositive", "withheld",
                                           "blank", "invalid format", "invalid format", "priced"])

    def test_uncertain_inputs(self):
        raw = pd.DataFrame({
            "Unnamed: 0": ["0"] * 4, "brand": ["Rolex"] * 4,
            "ref": ["126710 blro", "5711/1A-010", "Royal Oak", ""],
            "price": ["$90", "$90", "$90", ""], "cond": ["", "Fair", "", ""],
            "condition": ["New", "Good", "", ""],
            "yop": ["2020 (Approximation)", "2019, 2020", "Unknown", ""],
            "size": ["36,5 mm", "32 x 45 mm", "", "100 mm"]
        })
        out = clean.clean_listings(raw)
        self.assertEqual(out.reference.tolist()[:2], ["126710BLRO", "5711/1A-010"])
        self.assertEqual(out.condition_clean.iloc[0], "New")
        self.assertTrue(out.condition_conflict.iloc[1])
        self.assertTrue(pd.isna(out.condition_clean.iloc[1]))
        self.assertEqual(out.production_year.dropna().tolist(), [2020])
        self.assertTrue(out.year_approximate.iloc[0])
        self.assertEqual(out.case_mm.dropna().tolist(), [36.5])
        self.assertEqual(out.decision.tolist()[-2:], ["review reference", "unavailable price"])
        self.assertTrue(clean.price_candidates(out).price_review.isna().all())

    def test_repeated_keys_fail(self):
        with self.assertRaises(ValueError):
            clean.check_key(pd.DataFrame({"key": [1, 1]}), ["key"])

    def test_source_snapshots(self):
        verify_raw()
        tables = clean.read_timepiece()
        self.assertEqual(len(tables["reference_country_prices"]), 1712)
        weekly = clean.read_weekly()
        self.assertEqual(weekly.groupby("week").size().tolist(), [9] * 9)
        self.assertEqual(weekly.slug.nunique(), 9)

    def test_saved_records(self):
        ledger = pd.read_parquet(DATA / "review/row_decisions.parquet")
        rows = pd.read_parquet(DATA / "processed/listings.parquet")
        self.assertEqual(ledger.decision.value_counts().to_dict(), {
            "outside scope": 137206, "unavailable price": 8353, "missing reference": 13540,
            "review reference": 1350, "eligible": 124042})
        self.assertTrue(rows.source_row.is_unique and ledger.source_row.is_unique)
        self.assertEqual(set(rows.source_row), set(ledger.loc[ledger.decision.eq("eligible"), "source_row"]))
        self.assertTrue(rows.ask_usd.notna().all() and rows.ask_usd.gt(0).all())
        self.assertTrue(rows.reference.ne("").all())
        self.assertEqual(rows.repeat_after_first.sum(), 5900)
        self.assertTrue(rows.loc[rows.peer_rows.lt(20), "price_review"].isna().all())
        pair = rows.loc[rows.condition.eq("Very good") & rows.brand.eq("Rolex")]
        medians = pair.groupby("reference").ask_usd.median()
        self.assertEqual(medians["126710BLRO"], 22133)
        self.assertEqual(medians["126710BLNR"], 19126.5)


if __name__ == "__main__":
    unittest.main()
