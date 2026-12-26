"""Sanity and disclosure checks for the manually released dashboard."""
import json
import unittest
from src.portfolio import DOCS


class PublicLabTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = (DOCS/'assets/price-data.js').read_text()
        cls.data = json.loads(source.removeprefix('window.priceStudy=').strip().removesuffix(';'))

    def test_cells(self):
        cells = self.data['cells']
        keys = {(r['reference'],r['condition'],r['production_year']) for r in cells}
        self.assertEqual(len(keys),len(cells))
        self.assertEqual(len(keys),420)
        self.assertEqual(len({r['reference'] for r in cells}),78)
        for r in cells:
            self.assertEqual(set(r),{'reference','family','condition','production_year','year_count',
                                     'comparables','estimate','base','low','high'})
            self.assertGreaterEqual(r['year_count'],5)
            self.assertLessEqual(r['year_count'],r['comparables'])
            self.assertTrue(0 < r['low'] < r['estimate'] < r['high'])
        example = next(r for r in cells if r['reference']=='126710BLRO'
                       and r['condition']=='Very good' and r['production_year']==2022)
        self.assertAlmostEqual(example['estimate'],22119+12/22*670,places=4)

    def test_forecasts_use_past_only(self):
        weekly = self.data['weeks']
        self.assertEqual(len(weekly),45)
        for name in {row['item_name'] for row in weekly}:
            rows = [row for row in weekly if row['item_name']==name]
            self.assertEqual(len(rows),9)
            for i in range(3,9):
                prices=[row['ask_usd'] for row in rows[i-3:i]]
                self.assertEqual(rows[i]['Last week'],prices[-1])
                self.assertAlmostEqual(rows[i]['Mean of 3'],sum(prices)/3,places=4)
                self.assertEqual(rows[i]['Median of 3'],sorted(prices)[1])
        self.assertEqual(self.data['weekly']['Validation'][0]['method'],'Last week')
        self.assertEqual(self.data['archive']['Validation'][0]['method'],'Year blend')
