"""Exercise a disposable copy of the SQL model, never a learner's database."""
from contextlib import redirect_stdout
import io
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import duckdb
import nbformat

from src.database import build, INPUTS, PROCESSED, ROOT


class SQLTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = TemporaryDirectory()
        cls.addClassCleanup(cls.tmp.cleanup)
        cls.path = Path(cls.tmp.name) / "demo.duckdb"
        with redirect_stdout(io.StringIO()):
            build(cls.path)
            build(cls.path)

    def setUp(self):
        self.db = duckdb.connect(str(self.path))
        self.addCleanup(self.db.close)

    def test_counts_and_reference_key(self):
        for source, fact in INPUTS.items():
            count = self.db.table("market." + fact).count("*").fetchone()[0]
            self.assertEqual(count, self.db.read_parquet(str(PROCESSED / f"{source}.parquet"))
                             .count("*").fetchone()[0])
        self.assertEqual(self.db.sql("""
            SELECT count(*), count(DISTINCT reference) FROM analysis.reference_summary
        """).fetchone(), (11334, 11306))
        self.assertEqual(self.db.table("market.dim_reference").count("*").fetchone()[0], 11347)
        with self.assertRaises(duckdb.ConstraintException):
            self.db.execute("INSERT INTO market.dim_reference VALUES ('Rolex', '126710BLRO')")
        with self.assertRaises(duckdb.ConstraintException):
            self.db.execute("""INSERT INTO market.fact_price VALUES
                ('2026-12-13','US','Rolex','no_such_ref','Unknown',1,1,1,1)""")

    def test_paired_prices(self):
        result = self.db.sql("""
            SELECT matched_refs, lower_count, round(available_gap_pct, 1),
                   round(matched_gap_pct, 1), round(typical_pair_gap_pct, 1)
            FROM analysis.market_summary WHERE country_code = 'HK' ORDER BY snapshot_date
        """).fetchall()
        self.assertEqual(result, [(45, 43, 9.0, -11.3, -13.4), (49, 45, 6.7, -7.8, -13.6)])
        self.assertEqual(self.db.sql("""
            SELECT count(*) - count(DISTINCT (snapshot_date, country_code, brand, reference))
            FROM analysis.us_pairs
        """).fetchone()[0], 0)
        self.assertEqual(self.db.sql("""
            SELECT count(*), count(matched_gap_pct)
            FROM analysis.market_summary WHERE matched_refs = 0
        """).fetchone(), (21, 0))

    def test_activity(self):
        self.assertEqual(self.db.sql("""
            SELECT source_set, followed, marked_14d, round(marked_14d_pct, 1), active_sample
            FROM analysis.dealer_activity
            WHERE model = 'GMT-Master II' AND snapshot_date = '2026-12-13'
            ORDER BY source_set
        """).fetchall(), [('stricter', 279, 93, 33.3, 484), ('wider', 358, 96, 26.8, 484)])

    def test_weekly_gaps_and_source_flags(self):
        self.assertEqual(self.db.sql("""
            SELECT count(*), count(weekly_change_pct) FROM analysis.weekly_changes
        """).fetchone(), (81, 72))
        self.db.execute("BEGIN")
        try:
            self.db.execute("DELETE FROM market.fact_weekly WHERE week_start = '2026-11-02'")
            self.db.execute("UPDATE market.fact_weekly SET stale_source = true WHERE week_start = '2026-11-23'")
            self.assertEqual(self.db.sql("""
                SELECT count(weekly_change_pct) FROM analysis.weekly_changes
                WHERE week_start IN ('2026-11-09','2026-11-23','2026-11-30')
            """).fetchone()[0], 0)
        finally:
            self.db.execute("ROLLBACK")

    def test_failed_load_rolls_back(self):
        folder = Path(self.tmp.name) / "broken"
        folder.mkdir()
        for source in INPUTS:
            filename = source + ".parquet"
            if source == "weekly_watches":
                self.db.sql("SELECT 1 AS wrong_field").write_parquet(str(folder / filename))
            else:
                (folder / filename).symlink_to(PROCESSED / filename)
        with self.assertRaises(duckdb.BinderException):
            build(self.path, folder)
        self.assertEqual(self.db.sql('SELECT COUNT(*) FROM analysis.weekly_changes').fetchone()[0], 81)

    @unittest.skipUnless((ROOT / "notebooks/02_duckdb_and_sql.ipynb").exists(), "Local study materials")
    def test_workbook_and_lesson_agree(self):
        book = nbformat.read(ROOT / "notebooks/02_duckdb_and_sql.ipynb", as_version=4)
        cells = [c.source.removeprefix("%%sql\n") for c in book.cells if c.source.startswith("%%sql\n")]
        script = (ROOT / "sql/03_workbook.sql").read_text()
        self.assertEqual(len(cells), len(self.db.extract_statements(script)))
        for query in cells:
            self.assertIn(query, script)
            self.assertTrue(self.db.execute(query).fetchall())
        self.assertEqual(self.db.execute(cells[7]).fetchone()[2], 15.72)
        self.assertEqual(sum(r[2] for r in self.db.execute(cells[8]).fetchall()), 185)
