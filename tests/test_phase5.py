"""Checks against the pinned watch database and the generated Tableau workbook."""
import unittest
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import duckdb
import pandas as pd

from src.tableau import BOOK, DB, OUT, ROOT, SOURCES, DEFAULT, CONTROLS


class DashboardTests(unittest.TestCase):
    def test_all_flat_files_against_database(self):
        with duckdb.connect(str(DB),read_only=True) as db:
            queries=db.extract_statements((ROOT/'sql/04_tableau.sql').read_text())
            for source,q,n in zip(SOURCES,queries,[1300,62,18,289],strict=True):
                data=db.execute(q).df()
                self.assertEqual(len(data),n)
                saved=pd.read_csv(OUT/'Data'/f'{source}.csv',dtype={'Code':str})
                pd.testing.assert_frame_equal(saved,data,check_dtype=False,rtol=1e-10)

    def test_parameter_populations(self):
        pairs=pd.read_csv(OUT/'Data/Pairs.csv')
        self.assertEqual(pairs.Market.nunique(),14)
        self.assertFalse(pairs.duplicated(['Snapshot','Market','Code']).any())
        groups=pairs.groupby(['Snapshot','Market'])
        self.assertEqual(len(groups),28)
        for _,g in groups:
            self.assertGreaterEqual(len(g),10)
            self.assertTrue((g.Matched==len(g)).all())
            self.assertTrue((g.Cheaper==(g.Gap<0).sum()).all())
            self.assertAlmostEqual(g.Gap.median(),g.TypicalGap.min())
            self.assertAlmostEqual(g.LocalUSD.median()/g.USUSD.median()-1,g.MatchedGap.min())
            for _,family in g.groupby('Family'):
                self.assertAlmostEqual(family.Gap.median(),family.FamilyGap.min())
        hk=groups.get_group(('13 Dec 2026','Hong Kong'))
        self.assertEqual([round(hk[f].min()*100,2) for f in ['AllGap','MatchedGap','TypicalGap']],[6.75,-7.84,-13.63])
        self.assertEqual((len(hk),sum(hk.Gap<0),sum(hk.Family=='GMT-Master II')),(49,45,5))

    def test_other_pages(self):
        ex=pd.read_csv(OUT/'Data/Explorer.csv')
        self.assertEqual(len(ex.groupby(['Snapshot','Code'])),8)
        for _,g in ex.groupby(['Snapshot','Code']):
            self.assertEqual(g.Market.nunique(),len(g))
            self.assertEqual(g.SpreadUSD.min(),g.PriceUSD.max()-g.PriceUSD.min())
            self.assertEqual(sum(g.Benchmark=='US'),1)
        d=pd.read_csv(OUT/'Data/Dealers.csv')
        self.assertFalse(d.duplicated(['Snapshot','Family']).any())
        self.assertFalse(d.Family.eq('All models').any())
        for prefix in ['Wide','Strict']:
            self.assertTrue(((d[prefix+'Sold']/d[prefix+'N']-d[prefix+'Rate']).abs()<1e-9).all())
            self.assertLessEqual(d[prefix+'Rate'].max(),.6)
        self.assertEqual(d[(d.Snapshot=='13 Dec 2026')&(d.Family=='GMT-Master II')].iloc[0,2:4].tolist(),[96,358])
        c=pd.read_csv(OUT/'Data/Condition.csv')
        for (_,g),n in zip(c.groupby('MinimumRows'),[127,91,71],strict=True):
            self.assertEqual(len(g),n)
            self.assertEqual(g.Code.nunique(),n)
            self.assertEqual(sum(g.Position<=10),10)
            self.assertAlmostEqual(g.Premium.median(),g.TypicalPremium.min())
            self.assertEqual(sum(g.Premium>.10),g.OverTen.min())
            self.assertEqual(sum(g.Premium>0),g.Positive.min())

    def test_editable_workbook(self):
        twb=OUT/(BOOK+'.twb')
        root=ET.parse(twb)
        self.assertEqual(len(root.findall('dashboards/dashboard')),4)
        self.assertEqual(len(root.findall('worksheets/worksheet')),21)
        self.assertEqual(len(root.findall('actions/action')),4)
        self.assertEqual(len(root.findall('windows/window[@hidden="true"]')),21)
        self.assertEqual(root.find('windows/window[@maximized="true"]').get('name'),'01 Markets')
        defs=root.find('datasources/datasource[@name="Parameters"]')
        self.assertEqual({p.get('name')[1:-1]:p.get('value').strip('"') for p in defs},DEFAULT)
        for sheet in root.findall('worksheets/worksheet'):
            view=sheet.find('table/view')
            main=view.find('datasources/datasource').get('name')
            self.assertIn(main,SOURCES)
            self.assertIn('KeepSelection',view.find('filter').get('column'))
            self.assertIsNotNone(sheet.find('.//breakdown'))
        for board,source in zip(root.findall('dashboards/dashboard'),SOURCES,strict=True):
            controls=[e.get('param') for e in board.findall('zones/zone[@type-v2="paramctrl"]')]
            self.assertEqual(controls,['[Parameters].['+f+']' for f in CONTROLS[source]])
        if twb.with_suffix('.twbx').exists():
            with ZipFile(twb.with_suffix('.twbx')) as z:
                self.assertEqual(set(z.namelist()),{twb.name}|{f'Data/{s}.hyper' for s in SOURCES})
                self.assertEqual(z.read(twb.name),twb.read_bytes())
                for name in SOURCES:
                    self.assertEqual(z.read(f'Data/{name}.hyper'),(OUT/'Data'/f'{name}.hyper').read_bytes())

    @unittest.skipUnless((ROOT / "reports/05_lesson.html").exists(), "Local study materials")
    def test_guide_and_demo(self):
        lesson=(ROOT/'reports/05_lesson.html').read_text()
        self.assertEqual(lesson.count('<circle '),94)
        self.assertEqual(lesson.count('<h2 id="step'),10)
        self.assertIn('id="gmt"',lesson)
        self.assertIn('45 of 49',lesson)
        self.assertIn('43 of 45',lesson)
        self.assertIn('−13.43%',lesson)
