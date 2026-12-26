"""Statistical checks, held-out prediction integrity and saved teaching materials."""
import unittest

import duckdb
import nbformat
import numpy as np
import pandas as pd

from src.database import DB, ROOT
from src.inference import (bootstrap_condition_gap, bootstrap_medians, condition_pairs,
                           evaluate, family_bootstrap, model_cohort, sign_test)


class StatisticalTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with duckdb.connect(str(DB), read_only=True) as db:
            cls.rows = db.sql("""
                SELECT reference, condition, production_year, year_approximate,
                       ask_usd, repeat_after_first
                FROM market.fact_listing
                WHERE brand='Rolex' AND condition IN ('Unworn','Very good')
                ORDER BY source_row
            """).df()
            cls.dec = db.sql("""
                SELECT model, gap_pct FROM analysis.us_pairs
                WHERE snapshot_date='2026-12-13' AND country_code='HK'
                ORDER BY reference
            """).df()

    def test_sign_ties_symmetry_and_invalid_inputs(self):
        result = sign_test([11,12,13,10], 10)
        self.assertEqual(result, dict(above=3, below=0, ties=1, two_sided_p=.25))
        self.assertEqual(sign_test([-1,-2,-3,0])['two_sided_p'], .25)
        self.assertEqual(sign_test([-1,1])['two_sided_p'], 1)
        for values in [[], [0,0], [1,np.nan]]:
            with self.assertRaises(ValueError):
                sign_test(values)

    def test_condition_sample_and_thresholds(self):
        pairs = condition_pairs(self.rows)
        self.assertEqual(len(pairs), 91)
        self.assertEqual(pairs.filter(like='n_').sum().sum(), 21188)
        self.assertEqual(len(condition_pairs(self.rows[self.rows.condition == 'Unworn'])), 0)
        zero = sign_test(pairs.gap_pct)
        self.assertEqual(zero['above'], 90)
        self.assertEqual(zero['two_sided_p'], 184/2**91)
        ten = sign_test(pairs.gap_pct, 10)
        self.assertEqual(ten['above'], 52)
        self.assertAlmostEqual(ten['two_sided_p'], .20817442238)
        np.testing.assert_allclose(np.quantile(bootstrap_medians(pairs.gap_pct), [.025,.975]),
                                   [8.69,13.04], atol=.005)

    def test_resampling_units(self):
        np.testing.assert_allclose(bootstrap_condition_gap([110,110], [100], draws=5), 10)
        # Perfectly offsetting gaps in every family always yield median zero.
        toy = pd.DataFrame({'model':['A','A','B','B'], 'gap_pct':[-1,1,-10,10]})
        np.testing.assert_equal(family_bootstrap(toy, draws=40), np.zeros(40))
        self.assertEqual(sign_test(self.dec.gap_pct)['below'], 45)
        self.assertAlmostEqual(self.dec.gap_pct.median(), -13.63, places=2)
        subset = self.rows[self.rows.reference.eq('126710BLRO')]
        for year, expected in [(None,[2.29,6.40]), (2022,[-4.59,7.83])]:
            s = subset if year is None else subset[subset.production_year.eq(year) & ~subset.year_approximate]
            draws = bootstrap_condition_gap(s[s.condition.eq('Unworn')].ask_usd,
                                            s[s.condition.eq('Very good')].ask_usd)
            np.testing.assert_allclose(np.quantile(draws,[.025,.975]), expected, atol=.005)

    def test_same_holdouts_and_train_only_fits(self):
        data = model_cohort(self.rows)
        self.assertEqual((len(data), data.reference.nunique()), (10146,83))
        self.assertFalse(data.duplicated().any())
        scores = evaluate(data)
        methods = ['ref_median','condition_median','log_model']
        errors = scores[methods].sub(scores.ask_usd,axis=0).abs()
        np.testing.assert_allclose(errors.mean(), [3021.01,2955.61,3012.52], atol=.005)
        self.assertEqual(errors.groupby(scores.fold).mean().idxmin(axis=1).tolist(),
                         ['condition_median']*5)
        # Perturb every evaluation label in one fold. Its own predictions must be unchanged.
        held = scores.fold.eq(0)
        changed = data.copy()
        changed.loc[held,'ask_usd'] *= 2
        np.testing.assert_allclose(evaluate(changed).loc[held,methods], scores.loc[held,methods])
        for fold in range(5):
            test = scores.fold.eq(fold)
            train = scores[~test]
            grouped = train.groupby(['reference','condition']).ask_usd.median()
            predicted = scores[test].set_index(['reference','condition']).condition_median
            np.testing.assert_allclose(predicted, grouped.reindex(predicted.index))

    @unittest.skipUnless((ROOT / "notebooks/04_statistical_analysis.ipynb").exists(), "Local study materials")
    def test_saved_lesson(self):
        book = nbformat.read(ROOT / 'notebooks/04_statistical_analysis.ipynb', as_version=4)
        nbformat.validate(book)
        html = (ROOT / 'reports/04_lesson.html').read_text()
        for i in range(1,11):
            self.assertEqual(html.count(f'id="step{i}"'), 1)
        for threshold in [0,5,10,15]:
            self.assertIn(f'id="threshold{threshold}"', html)
            self.assertIn(f'#threshold{threshold}:checked', html)
        self.assertIn('id="checkpoint"', html)
        self.assertEqual(html.count('data:image/png;base64,'), 6)
        for cell in book.cells:
            if cell.cell_type == 'code':
                self.assertIsNotNone(cell.execution_count)
                self.assertFalse(any(o.output_type == 'error' for o in cell.outputs))
            if 'figure' in cell.metadata:
                self.assertTrue((ROOT / 'reports/figures' / (cell.metadata.figure+'.png')).exists())
