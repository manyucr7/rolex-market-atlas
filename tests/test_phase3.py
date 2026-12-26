"""Independent SQL checks for the archived EDA examples and the saved lesson."""
import unittest

import duckdb
import nbformat

from src.database import DB, ROOT


class EdaTests(unittest.TestCase):
    def setUp(self):
        self.db = duckdb.connect(str(DB), read_only=True)
        self.addCleanup(self.db.close)

    def test_condition_thresholds(self):
        result = self.db.sql("""
            WITH counts AS (
                SELECT reference, condition, ask_usd,
                       count(*) OVER (PARTITION BY reference, condition) AS n
                FROM market.fact_listing
                WHERE brand='Rolex' AND condition IN ('Very good','Unworn')
            ), groups AS (
                SELECT reference, min(n) AS smallest, count(*) AS total,
                       median(ask_usd) FILTER (WHERE condition='Unworn') AS uw,
                       median(ask_usd) FILTER (WHERE condition='Very good') AS vg
                FROM counts GROUP BY reference HAVING count(DISTINCT condition)=2
            )
            SELECT cutoff, count(*), sum(total), round(median(100*(uw/vg-1)),2)
            FROM groups CROSS JOIN (VALUES (10),(20),(30)) AS thresholds(cutoff)
            WHERE smallest >= cutoff GROUP BY cutoff ORDER BY cutoff
        """).fetchall()
        self.assertEqual(result, [(10,127,26055,12.89), (20,91,21188,11.55), (30,71,17290,10.63)])

    def test_pepsi_histogram(self):
        self.assertEqual(self.db.sql("""
            SELECT count(*), countif(ask_usd >= 20000 AND ask_usd < 25000),
                   countif(ask_usd >= 30000), max(ask_usd)
            FROM market.fact_listing WHERE brand='Rolex' AND reference='126710BLRO'
        """).fetchone(), (464,388,10,95925))

    def test_common_basket(self):
        results = self.db.sql("""
            WITH shared AS (
                SELECT * FROM market.fact_price
                WHERE snapshot_date='2026-12-13' AND country_code IN ('US','HK','GB','JP')
                QUALIFY count(DISTINCT country_code) OVER (PARTITION BY reference) = 4
            )
            SELECT country_code, count(*), median(median_asking_usd)
            FROM shared GROUP BY country_code ORDER BY country_code
        """).fetchall()
        self.assertEqual(results, [('GB',28,17729),('HK',28,17314.5),('JP',28,18109),('US',28,19159)])

    def test_family_influence(self):
        result = self.db.sql("""
            WITH codes AS (
                SELECT DISTINCT model, reference, worldwide_median_usd
                FROM market.fact_price WHERE snapshot_date='2026-12-13'
            ), prices AS (
                SELECT model, median(worldwide_median_usd) AS price FROM codes GROUP BY model
            )
            SELECT count(*), round(corr(price,marked_14d_pct),2),
                round(corr(price,marked_14d_pct) FILTER (WHERE model <> 'Day-Date'),2)
            FROM prices JOIN analysis.dealer_activity USING (model)
            WHERE source_set='wider' AND snapshot_date='2026-12-13'
        """).fetchone()
        self.assertEqual(result, (13,-0.38,-0.06))

    def test_weekly_change(self):
        result = self.db.sql("""
            SELECT count(*), countif(weekly_change_pct > 0),
                   round(100*(arg_max(ask_usd,week_start)/arg_min(ask_usd,week_start)-1),2)
            FROM analysis.weekly_changes WHERE slug='rolex-gmt-master-ii-pepsi-126710blro'
        """).fetchone()
        self.assertEqual(result, (9,3,-9.29))

    @unittest.skipUnless((ROOT / "notebooks/03_exploratory_analysis.ipynb").exists(), "Local study materials")
    def test_saved_lesson(self):
        book = nbformat.read(ROOT/'notebooks/03_exploratory_analysis.ipynb', 4)
        nbformat.validate(book)
        plots = [cell for cell in book.cells if 'figure' in cell.metadata]
        self.assertEqual(len(plots),7)
        html = (ROOT/'reports/03_lesson.html').read_text()
        self.assertEqual(html.count('data:image/png;base64,'),7)
        self.assertEqual(html.count('type="radio"'),4)
        for i in range(1,11):
            self.assertIn(f'id="step{i}"',html)
        for cell in plots:
            self.assertTrue((ROOT/'reports/figures'/(cell.metadata.figure+'.png')).is_file())
            self.assertTrue(cell.metadata.alt)
        for cell in book.cells:
            if cell.cell_type=='code':
                self.assertIsNotNone(cell.execution_count)
                self.assertFalse(any(o.output_type=='error' for o in cell.outputs))
