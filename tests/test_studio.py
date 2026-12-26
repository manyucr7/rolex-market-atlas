"""Check the public reference catalogue independently of raw files or WebGL."""
import json
import re
import unittest
from collections import Counter

from src.portfolio import DOCS
from src.studio_catalog import FEATURED


class StudioTests(unittest.TestCase):
    def test_original_archive_models_match_comparison_data(self):
        assets = DOCS / 'assets'
        catalog = json.loads((assets/'catalog.js').read_text().removeprefix(
            'window.catalog=').strip().removesuffix(';'))
        keys = {(brand, ref) for brand, refs in FEATURED.items() for ref in refs}
        self.assertEqual(len(FEATURED), 5)
        self.assertTrue(all(len(refs) == 6 for refs in FEATURED.values()))
        self.assertEqual(len(catalog), 11334)
        self.assertEqual(sum(r[3] for r in catalog), 124042)
        featured = [r for r in catalog if len(r) == 6]
        self.assertEqual({tuple(r[:2]) for r in featured}, keys)
        self.assertTrue(all(r[3] >= 10 and r[4] > 0 and r[5] > 0 for r in featured))
        ui = (assets/'studio.js').read_text()
        extras = (assets/'models.js').read_text()
        names = dict(re.findall(r"(\w+)='([^']+)'", extras))
        primary = re.findall(r"^ \['([^']+)','[^']+','([^']+)',", ui, re.M)
        additional = re.findall(r"^ model\((\w+),'[^']+','([^']+)'", extras, re.M)
        rendered = primary + [(names[b], c) for b, c in additional]
        self.assertEqual(Counter(rendered), Counter(keys))
        html = (DOCS/'studio.html').read_text()
        self.assertLess(html.index('editions.js'), html.index('models.js'))
        self.assertLess(html.index('models.js'), html.index('studio.js'))
