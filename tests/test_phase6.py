"""Release checks that require neither credentials nor the raw archive."""
import csv
import json
import re
import unittest
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from src.portfolio import DOCS, PAGES, OUT, SOURCES, BOOK, field_type


class ReleaseTests(unittest.TestCase):
    def test_release_contains_only_expected_files(self):
        with ZipFile(DOCS/'Rolex-Market-Atlas.twbx') as z:
            self.assertIsNone(z.testzip())
            self.assertCountEqual(z.namelist(), [BOOK+'.twb', *[f'Data/{s}.hyper' for s in SOURCES]])
            self.assertEqual(z.read(BOOK+'.twb'), (OUT/(BOOK+'.twb')).read_bytes())
            for name in z.namelist():
                self.assertNotRegex(z.read(name), rb'/(Users|private/var|home)/')

    def test_count_card_binds_both_values_to_text(self):
        sheet=ET.parse(OUT/(BOOK+'.twb')).find("worksheets/worksheet[@name='Pairs Matched']")
        self.assertCountEqual([t.get('column') for t in sheet.findall('.//encodings/text')],
                              ['[Pairs].[min:Cheaper:qk]','[Pairs].[min:Matched:qk]'])

    def test_phone_layouts_reuse_desktop_worksheets(self):
        dashboards=ET.parse(OUT/(BOOK+'.twb')).findall('./dashboards/dashboard')
        self.assertEqual(len(dashboards),4)
        for d in dashboards:
            phone=d.find("devicelayouts/devicelayout[@name='Phone']/zones")
            desktop=d.find('zones')
            ids=[z.get('id') for z in phone]
            self.assertEqual(len(ids),len(set(ids)))
            self.assertLessEqual(set(ids),{z.get('id') for z in desktop})
            self.assertCountEqual([z.get('name') for z in phone if z.get('name')],
                                  [z.get('name') for z in desktop if z.get('name')])
            for z in phone:
                for pos,extent in [('x','w'),('y','h')]:
                    self.assertGreaterEqual(int(z.get(pos)),0)
                    self.assertLessEqual(int(z.get(pos))+int(z.get(extent)),100001)

    def test_web_data_matches_every_aggregate(self):
        script=(DOCS/'assets/data.js').read_text()
        data=json.loads(script.removeprefix('window.ATLAS=').strip().removesuffix(';'))
        self.assertCountEqual(data,SOURCES)
        for source in SOURCES:
            with (OUT/'Data'/f'{source}.csv').open() as f:
                for row,shown in zip(csv.DictReader(f),data[source],strict=True):
                    self.assertEqual(shown.keys(), row.keys())
                    for k,v in row.items():
                        if field_type(k)=='string':
                            self.assertEqual(v,shown[k])
                        else:
                            self.assertAlmostEqual(float(v),shown[k],places=8)

    def test_relative_navigation(self):
        for slug in PAGES:
            html=(DOCS/f'{slug}.html').read_text()
            self.assertEqual(html.count('aria-current="page"'),1)
            for name in PAGES:
                self.assertIn(f'href="{name}.html"',html)
            for path in re.findall(r'(?:href|src)="([^"]+)"',html):
                if not path.startswith(('https://','#')):
                    self.assertFalse(path.startswith('/'))
                    self.assertTrue((DOCS/path.split('#')[0].split('?')[0]).is_file(),path)
        self.assertGreater((DOCS/'assets/watch.js').stat().st_size,10000)
