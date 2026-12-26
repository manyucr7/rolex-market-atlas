"""Consistency and privacy checks for the public comparison pages."""
from collections import defaultdict
import json
from statistics import median
import unittest

from src.portfolio import DOCS


def asset(file):
    contents = (DOCS/'assets'/file).read_text()
    return json.loads(contents.split('=', 1)[1].strip().removesuffix(';'))


class InsightsTests(unittest.TestCase):
    def test_matched_and_full_medians(self):
        market = asset('markets-data.js')
        baskets = defaultdict(list)
        for row in asset('data.js')['Pairs']:
            baskets[row['Snapshot'], row['Market']].append(row)
        self.assertEqual(len(baskets), 28)
        for (day, country), rows in baskets.items():
            full = market['all'][day]
            self.assertAlmostEqual(full[country]/full['United States']-1, rows[0]['AllGap'])
            local = median(r['LocalUSD'] for r in rows)
            us = median(r['USUSD'] for r in rows)
            self.assertAlmostEqual(local/us-1, rows[0]['MatchedGap'])

    def test_library_quotes(self):
        quotes = {}
        groups = defaultdict(list)
        for r in asset('markets-data.js')['library']:
            k = r['Snapshot'], r['Code'], r['Market']
            self.assertNotIn(k, quotes)
            quotes[k] = r
            groups[k[:2]].append(r)
        self.assertEqual(len(groups), 279)
        for group in groups.values():
            self.assertGreater(len(group), 1)
            self.assertEqual(sum(t['Benchmark']=='US' for t in group), 1)
        for row in asset('data.js')['Explorer']:
            quote = quotes[row['Snapshot'], row['Code'], row['Market']]
            for key in ('Listings', 'Sources', 'PriceUSD'):
                self.assertEqual(quote[key], row[key])

    def test_condition_disclosure(self):
        counts = {b+'|'+c:n for b,c,_,n,*rest in asset('catalog.js')}
        for key, rows in asset('mix.js')['rows'].items():
            self.assertGreaterEqual(counts[key], 10)
            self.assertLessEqual(sum(n for _,n,_ in rows),counts[key])
            for _,n,price in rows:
                self.assertGreaterEqual(n, 5)
                self.assertEqual(price is None, n < 10)

    def test_group_errors_reconcile_to_full_sample(self):
        for split, segments in asset('errors.js').items():
            scores = {r['method']:r for r in asset('price-data.js')['archive'][split]}
            for groups in segments.values():
                n = sum(r['n'] for r in groups)
                self.assertTrue(all(r['n'] >= 10 for r in groups))
                for column, name in [('base','Condition'), ('year','Year blend')]:
                    self.assertEqual(n, scores[name]['n'])
                    avg = sum(r[column]*r['n'] for r in groups)/n
                    self.assertAlmostEqual(avg, scores[name]['MAE'], delta=.01)

    def test_dealer_counts_and_coverage(self):
        coverage = asset('dealer-coverage.js')
        for row in asset('data.js')['Dealers']:
            counts = coverage[row['Snapshot']]['counts']
            n = counts[row['Family']]
            self.assertTrue(0 < n['stricter'] <= n['wider'] <= counts['All models']['wider'])
            self.assertLessEqual(n['stricter'], counts['All models']['stricter'])
            self.assertGreaterEqual(row['WideN']-row['StrictN'], row['WideSold']-row['StrictSold'])
            self.assertGreaterEqual(row['WideSold'], row['StrictSold'])
        self.assertEqual(coverage['13 Dec 2026']['counts']['GMT-Master II'], {'wider':27,'stricter':19})
        self.assertEqual(coverage['10 Nov 2026']['counts']['GMT-Master II'], {'wider':13,'stricter':9})
