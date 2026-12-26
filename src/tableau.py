"""Build a portable, editable Tableau Public workbook from the local analytics model."""
from copy import deepcopy
import csv
import xml.etree.ElementTree as ET
import zipfile

import duckdb
from .database import ROOT, DB

OUT = ROOT / 'dashboard'
SOURCES = ('Pairs', 'Explorer', 'Dealers', 'Condition')
BOOK = 'Rolex Market Atlas'


def export():
    (OUT/'Data').mkdir(exist_ok=True, parents=True)
    sql = (ROOT/'sql/04_tableau.sql').read_text()
    with duckdb.connect(str(DB), read_only=True) as db:
        for name, statement in zip(SOURCES, db.extract_statements(sql), strict=True):
            frame = db.execute(statement).df()
            print(name, len(frame), 'rows')
            if frame.isna().any().any():
                raise ValueError(f'Review missing values in {name} before release')
            frame.to_csv(OUT/'Data'/f'{name}.csv', index=False)


# Tableau's XML uses internal names for fields, aggregations and view geometry.
INK, TEAL, GOLD, MUTED = '#142f35', '#08776e', '#ac671d', '#4b6469'
PAPER, WHITE = '#f5f4ee', '#ffffff'
W, H = 1080, 710
DIMS = set('Snapshot Market Code Family Direction Benchmark Threshold MinimumRows'.split())
CONTROLS = {
    'Pairs': ['Snapshot','Market'], 'Explorer': ['Snapshot','Code'],
    'Dealers': ['Snapshot'], 'Condition': ['MinimumRows']}
DEFAULT = dict(Snapshot='13 Dec 2026', Market='Hong Kong', Code='126710BLRO',
               MinimumRows='20 per condition')
TITLES = dict(Snapshot='Snapshot', Market='Compare with US', Code='Rolex reference',
              MinimumRows='Minimum sample')
RATES = 'Gap FamilyGap AllGap TypicalGap MatchedGap Premium TypicalPremium WideRate StrictRate'.split()


def add(parent, tag, **attrs):
    return ET.SubElement(parent, tag, {k.rstrip('_').replace('_','-'):str(v) for k,v in attrs.items()})


def fmt(parent, attr, value, **attrs):
    add(parent, 'format', attr=attr, value=value, **attrs)


def run(parent, label, size=10, color=INK, bold=False):
    r = add(parent,'run', fontsize=size, fontcolor=color, fontname='Tableau Bold' if bold else 'Tableau Book')
    r.text = label


def quote(s):
    return f'"{s}"'


def field(name):
    return f'[{name}]'


def parameter(name):
    return '[Parameters].'+field(name)


def field_type(f):
    if f in DIMS or f.startswith('Keep'):
        return 'string'
    return 'real' if f in RATES or f.endswith('USD') or f in ('Days','OverTen','Positive','GoodN','UnwornN') else 'integer'


def extracts():
    """Write one independently aggregated table per dashboard. No source workbooks required."""
    from tableauhyperapi import (Connection, CreateMode, HyperProcess, Inserter, SqlType,
                                 TableDefinition, TableName, Telemetry)
    types = {'integer': (SqlType.big_int(),int), 'real': (SqlType.double(),float),
             'string': (SqlType.text(),str)}
    with HyperProcess(Telemetry.DO_NOT_SEND_USAGE_DATA_TO_TABLEAU,
                      parameters={'log_config':''}) as engine:
        for name in SOURCES:
            with (OUT/'Data'/f'{name}.csv').open() as stream, Connection(
                    engine.endpoint, str(OUT/'Data'/f'{name}.hyper'),
                    CreateMode.CREATE_AND_REPLACE) as db:
                reader=csv.reader(stream)
                columns=next(reader)
                definition=TableDefinition(TableName('Extract','Extract'),[
                    TableDefinition.Column(f,types[field_type(f)][0]) for f in columns])
                db.catalog.create_schema('Extract')
                db.catalog.create_table(definition)
                with Inserter(db,definition) as insert:
                    count=0
                    for row in reader:
                        insert.add_row([types[field_type(f)][1](v) for f,v in zip(columns,row,strict=True)])
                        count+=1
                    insert.execute()
                if db.execute_scalar_query('SELECT count(*) FROM "Extract"."Extract"')!=count:
                    raise ValueError(name)


def datasource(root, name, fields):
    ds = add(root,'datasource',inline='true',name=name,version='18.1')
    conn = add(ds,'connection',class_='hyper',dbname=f'Data/{name}.hyper',
               authentication='auth-none',author_locale='en_US',default_settings='yes',
               username='tableau_internal_user')
    add(conn,'relation',name='Extract',table='[Extract].[Extract]',type='table')
    add(ds,'aliases',enabled='yes')
    definitions = {}
    expressions = {'KeepSelection':' AND '.join(f'[{f}] = {parameter(f)}' for f in CONTROLS[name])}
    if name == 'Condition':
        expressions['KeepLeaders']='[Position] <= 10'
    for f in fields+list(expressions):
        is_dim = field_type(f)=='string'
        col = add(ds,'column',datatype=field_type(f),name=field(f),
                  role='dimension' if is_dim else 'measure',type='nominal' if is_dim else 'quantitative')
        if f in expressions:
            add(col,'calculation',class_='tableau',formula=f'IF {expressions[f]} THEN "Show" ELSE "Hide" END')
        elif not is_dim:
            col.set('aggregation','Min')
            col.set('default-format', ('p0.00%;-0.00%' if f in RATES else
                    'c"$"#,##0' if f.endswith('USD') else 'n#,##0'))
        definitions[f] = col
    return definitions


class Board:
    def __init__(self, workbook, source, name, title):
        self.src, self.book = source, workbook
        self.name = name
        self.dash = d = add(workbook.dashes, 'dashboard', name=name)
        add(d,'style')
        add(d,'size',minheight=H,maxheight=H,minwidth=W,maxwidth=W)
        self.params(d)
        self.zones = add(d,'zones')
        self.window = add(workbook.windows,'window',class_='dashboard',name=name)
        if source=='Pairs':
            self.window.set('maximized','true')
        self.points = add(self.window,'viewpoints')
        add(self.window,'active',id='-1')
        self.zone(0,0,W,H,PAPER,type_v2='layout-basic')
        self.text(0,0,W,76,'',bg=INK)
        self.text(26,10,600,22,'ROLEX    /    MARKET ATLAS      ·      '+name.upper(),9,'#e9c98b',True,INK)
        self.text(26,32,1025,39,title,21,WHITE,True,INK)
        for i,key in enumerate(CONTROLS[source]):
            z=self.zone(26+i*225,84,210,52,WHITE,type_v2='paramctrl',mode='compact',
                        param=parameter(key),custom_title='true')
            run(add(z,'formatted-text'),TITLES[key],9,MUTED,True)
            self.finish(z)
        self.text(23,676,1040,23,('Philmore Koung  /  Luxury Watch Listings, 2023 release  ·  USD assumed' if source=='Condition'
              else 'Timepiece Hunter  /  timepiecehunter.com   ·   CC BY 4.0   ·   Adapted snapshots, 2026')+
              '      |      Abhimanyu Lakra',9,MUTED)

    def params(self, node):
        add(add(node,'datasources'),'datasource',name='Parameters')
        deps=add(node,'datasource-dependencies',datasource='Parameters')
        for key in CONTROLS[self.src]:
            deps.append(deepcopy(self.book.parameters[key]))

    def zone(self,x,y,w,h,bg,**attrs):
        z = add(self.zones,'zone',id=len(self.zones)+1,x=round(x*100000/W),y=round(y*100000/H),
                w=round(w*100000/W),h=round(h*100000/H),**attrs)
        style=add(z,'zone-style')
        for k,v in [('background-color',bg),('margin',0),('padding',0),('border-style','none')]:
            fmt(style,k,v)
        return z

    @staticmethod
    def finish(z):
        s=z.find('zone-style')
        z.remove(s)
        z.append(s)

    def text(self,x,y,w,h,label,size=10,color=INK,bold=False,bg=PAPER):
        z=self.zone(x,y,w,h,bg,type_v2='text')
        run(add(z,'formatted-text'),label,size,color,bold)
        self.finish(z)

    def sheet(self,name,box,mark,cols=None,rows=None,detail=(),label=None,
              tip='',color=TEAL,by=None,sort=None,leaders=False,metric=False):
        src = self.src
        defs=self.book.defs[src]
        ws=add(self.book.sheets,'worksheet',name=name)
        tbl=add(ws,'table')
        view=add(tbl,'view')
        self.params(view)
        # Tableau uses the first data source as the worksheet's primary table.
        view.find('datasources').insert(0,ET.Element('datasource', name=src))
        deps=add(view,'datasource-dependencies',datasource=src)
        filters=['KeepSelection']+(['KeepLeaders'] if leaders else [])
        fields=list(dict.fromkeys(f for f in [cols,rows,*detail,label,by,*filters] if f))
        for f in dict.fromkeys(CONTROLS[src]+(['Position'] if leaders else [])+fields):
            deps.append(deepcopy(defs[f]))
        names={}
        for f in fields:
            dim=field_type(f)=='string'
            ident=field(f'none:{f}:nk' if dim else f'min:{f}:qk')
            names[f]=field(src)+'.'+ident
            add(deps,'column-instance',column=field(f),derivation='None' if dim else 'Min',
                name=ident,pivot='key',type='nominal' if dim else 'quantitative')
        for f in filters:
            flt=add(view,'filter',class_='categorical',column=names[f])
            add(flt,'groupfilter',function='member',level=field('none:'+f+':nk'),member='"Show"')
        if sort:
            add(view,'computed-sort',column=names[rows],using=names[sort[0]],direction=sort[1])
        slices=add(view,'slices')
        for f in filters:
            add(slices,'column').text=names[f]
        add(view,'aggregation',value='true')
        style=add(tbl,'style')
        rule=add(style,'style-rule',element='field-labels')
        fmt(rule,'display-field-labels','false',scope='rows')
        axis=add(style,'style-rule',element='axis')
        for side,f in [('rows',rows),('cols',cols)]:
            if f and f not in DIMS:
                fmt(axis,'title',dict(USUSD='US median ask (USD)',Gap='Local gap vs US',
                    GoodUSD='Very good median (USD)',Premium='Unworn gap').get(f,''),
                    class_='0',scope=side,field=names[f])
        if cols in ('WideRate','StrictRate'):
            add(axis,'encoding',attr='space',class_='0',field=names[cols],field_type='quantitative',
                min='0',max='0.6',scope='cols',type='space')
        pane=add(add(tbl,'panes'),'pane',selection_relaxation_option='selection-relaxation-allow')
        add(add(pane,'view'),'breakdown',value='auto')
        add(pane,'mark',class_=mark)
        enc=add(pane,'encodings')
        if by:
            add(enc,'color',column=names[by])
        if label:
            add(enc,'text',column=names[label])
        for f in detail:
            # Tableau Public omits Detail-only fields in customized mark labels.
            add(enc,'text' if label=='Matched' and f=='Cheaper' else 'lod',column=names[f])
        if tip:
            tooltip=add(add(pane,'customized-tooltip'),'formatted-text')
            for i,line in enumerate(tip.split('|')):
                content=line.format(**{f:'<'+v+'>' for f,v in names.items()})
                run(tooltip, ('\n' if i else '')+content,11 if i==0 else 10,INK if i==0 else MUTED,i==0)
        if metric:
            content='<'+names[label]+'>'
            if label=='Matched':
                content='<'+names['Cheaper']+'> / '+content
            run(add(add(pane,'customized-label'),'formatted-text'),content,22,color,True)
        ps=add(pane,'style')
        if metric:
            cell=add(ps,'style-rule',element='cell')
            fmt(cell,'text-align','center')
        rule=add(ps,'style-rule',element='mark')
        fmt(rule,'mark-color',color)
        if by:
            ds=self.book.root.find(f'datasources/datasource[@name="{src}"]')
            add(ds,'column-instance',column=field(by),derivation='None',name=field('none:'+by+':nk'),pivot='key',type='nominal')
            palette=add(add(ds,'style'),'style-rule',element='mark')
            mapper=add(palette,'encoding',attr='color',field=field('none:'+by+':nk'),type='palette')
            for key,val in {'Direction':{'Lower':TEAL,'Higher':GOLD,'Equal':MUTED},
                'Threshold':{'Over 10%':TEAL,'At or below 10%':GOLD},
                'Benchmark':{'US':GOLD,'Local':TEAL}}[by].items():
                add(add(mapper,'map',to=val),'bucket').text=quote(key)
        if label:
            fmt(rule,'mark-labels-show','true')
        if mark=='Circle':
            fmt(rule,'size','1.25')
            fmt(rule,'mark-transparency','190')
        for tag,f in [('rows',rows),('cols',cols)]:
            add(tbl,tag).text=names.get(f,'')
        self.zone(*box,WHITE,name=name,show_title='false')
        add(add(self.points,'viewpoint',name=name),'zoom',type='entire-view')

    def cards(self,items):
        for i,(title,f,hint) in enumerate(items):
            x=26+260*i
            self.text(x,151,248,93,'',bg=WHITE)
            self.text(x+12,156,228,18,title,9,MUTED,True,WHITE)
            self.sheet(self.src+' '+f,(x+5,176,238,42),'Text',label=f,
                       detail={'Matched':['Cheaper'],'AllGap':['LocalCodes','USCodes']}.get(f,[]),
                       metric=True,color=TEAL if i==2 else INK,tip=title+'|{'+f+'}'+
                       {'Matched':'|{Cheaper} lower locally','AllGap':'|{LocalCodes} local vs {USCodes} US codes'}.get(f,''))
            self.text(x+12,219,230,21,hint,9,MUTED,False,WHITE)

    def panel(self,x,w,title,hint):
        self.text(x,260,w,397,'',bg=WHITE)
        self.text(x+14,271,w-26,26,title,13,INK,True,WHITE)
        self.text(x+14,300,w-26,35,hint,9,MUTED,False,WHITE)
        return (x+12,339,w-24,303)


def phone_layout(dashboard, source):
    """Reuse the desktop objects with a narrow two-column KPI strip and stacked plots."""
    device=add(add(dashboard,'devicelayouts'),'devicelayout',name='Phone')
    dealer=source=='Dealers'
    height=1550 if dealer else 1360
    add(device,'size',minheight=height,maxheight=height,sizing_mode='vscroll')
    target=add(device,'zones')
    zones=list(dashboard.find('zones'))
    def position(i,x,y,width,h,size=None):
        z=deepcopy(zones[i-1])
        z.attrib.update(x=str(round(x*100000/380)),y=str(round(y*100000/height)),
                        w=str(round(width*100000/380)),h=str(round(h*100000/height)))
        if size:
            for t in z.iter('run'):
                t.set('fontsize',str(size))
        target.append(z)
    position(1,0,0,380,height)
    position(2,0,0,380,98)
    position(3,9,4,360,26,8)
    position(4,9,29,360,66,15)
    double=len(CONTROLS[source])==2
    position(5,8,106,176 if double else 364,59)
    if double:
        position(6,194,106,178,59)
    credit=7 if double else 6
    position(credit,8,height-73,364,68,8)
    position(credit+1,9,169,362,85,9)
    if dealer:
        position(8,9,255,362,62,9)
    else:
        for j in range(4):
            i=credit+2+4*j
            x,y=8+184*(j%2),254+90*(j//2)
            position(i,x,y,178,84)
            position(i+1,x+3,y+3,172,24,8)
            position(i+2,x+2,y+27,174,54)
    for j in range(3 if dealer else 2):
        i=(9 if dealer else credit+18)+4*j
        h=380 if dealer else 412
        y=(322 if dealer else 438)+(h+6)*j
        position(i,8,y,364,h)
        position(i+1,13,y+2,354,34,11)
        position(i+2,13,y+35,354,58,9)
        position(i+3,11,y+96,358,h-103)


class Workbook:
    def __init__(self):
        root=self.root=ET.Element('workbook',{'version':'18.1','source-platform':'mac','source-build':'2024.3.3 (20243.25.0114.1153)'})
        add(add(root,'document-format-change-manifest'),'SortTagCleanup')
        add(root,'style')
        data=add(root,'datasources')
        params=add(data,'datasource',hasconnection='false',inline='true',name='Parameters',version='18.1')
        self.parameters={}
        self.defs={}
        for src in SOURCES:
            with (OUT/'Data'/f'{src}.csv').open() as file:
                reader=csv.DictReader(file)
                rows=list(reader)
            self.defs[src]=datasource(data,src,reader.fieldnames)
            for key in CONTROLS[src]:
                if key in self.parameters:
                    continue
                obj=add(params,'column',caption=TITLES[key],datatype='string',name=field(key),
                        param_domain_type='list',role='measure',type='nominal',value=quote(DEFAULT[key]))
                add(obj,'calculation',class_='tableau',formula=quote(DEFAULT[key]))
                members=add(obj,'members')
                for s in sorted({r[key] for r in rows}):
                    add(members,'member',value=quote(s))
                self.parameters[key]=obj
        self.actions=add(root,'actions')
        self.sheets=add(root,'worksheets')
        self.dashes=add(root,'dashboards')
        self.windows=add(root,'windows',source_height=40)

    def save(self):
        for dashboard,src,key in zip(self.dashes,SOURCES,('Family','Market','Family','Code'),strict=True):
            phone_layout(dashboard,src)
            name=dashboard.get('name')
            action=add(self.actions,'action',name=field('Highlight'+src),caption='Highlight by '+key)
            add(action,'activation',auto_clear='true',type='on-select')
            source=add(action,'source',dashboard=name,type='sheet')
            skip=[z.get('name') for z in dashboard.findall('zones/zone[@name]') if z.get('name').startswith(src+' ')]
            for ws in skip:
                add(source,'exclude-sheet',name=ws)
            command=add(action,'command',command='tsc:brush')
            if skip:
                add(command,'param',name='exclude',value=','.join(skip))
            add(command,'param',name='field-captions',value=key)
            add(command,'param',name='target',value=name)
        for sheet in self.sheets:
            w=add(self.windows,'window',class_='worksheet',hidden='true',name=sheet.get('name'))
            cards=add(w,'cards')
            side=add(add(cards,'edge',name='left'),'strip',size=160)
            for role in ('pages','filters','marks'):
                add(side,'card',type=role)
            top=add(cards,'edge',name='top')
            for role in ('columns','rows','title'):
                add(add(top,'strip',size=2147483647),'card',type=role)
            add(add(w,'viewpoint'),'zoom',type='entire-view')
        ET.indent(self.root)
        twb=OUT/(BOOK+'.twb')
        ET.ElementTree(self.root).write(twb,encoding='utf-8',xml_declaration=True)
        with zipfile.ZipFile(twb.with_suffix('.twbx'),'w',zipfile.ZIP_DEFLATED) as z:
            for p in [twb]+[OUT/'Data'/f'{n}.hyper' for n in SOURCES]:
                z.writestr(zipfile.ZipInfo(str(p.relative_to(OUT))),p.read_bytes(),zipfile.ZIP_DEFLATED)


def build():
    book=Workbook()
    b=Board(book,'Pairs','01 Markets','Where are Rolex asking prices lower?')
    b.text(501,91,540,42,'Compare with the US in USD. Match the references to control for watch mix. Markets need 10+ pairs in both snapshots.',10)
    b.cards([('ALL AVAILABLE','AllGap','Includes unmatched codes'),
             ('MATCHED BASKETS','MatchedGap','Difference between medians'),
             ('TYPICAL GAP','TypicalGap','Median of individual price gaps'),
             ('LOWER LOCALLY','Matched','Out of all matched references')])
    b.sheet('Price dispersion',b.panel(26,574,'Each reference against the US',
            'Teal dots sit below the US price. Amber dots sit above it. Hover for prices and sample sizes.'),
            'Circle','USUSD','Gap',['Code','Family','LocalUSD','LocalListings','USListings','LocalSources','USSources'],
            by='Direction',tip='{Family}   /   {Code}|Local   {LocalUSD}   ·   {LocalListings} asks   ·   {LocalSources} sources|US   {USUSD}   ·   {USListings} asks   ·   {USSources} sources|Gap vs US   {Gap}')
    b.sheet('Family gaps',b.panel(612,442,'Median gap by family',
            'Select a bar to highlight its dots. Click blank space to clear. Hover for the number of codes.'),
            'Bar','FamilyGap','Family',['FamilyN'],label='FamilyGap',sort=('FamilyGap','ASC'),
            tip='{Family}|Typical gap   {FamilyGap}|Matched codes   {FamilyN}')
    b=Board(book,'Explorer','02 References','Which market has the lowest median ask?')
    b.text(501,91,544,47,'Gold marks the US. Only markets with quotes appear. A missing country means insufficient coverage. Prices are asking medians in USD.',10)
    b.cards([('LOWEST MEDIAN','LowUSD','Lowest country median, USD'),
             ('HIGHEST MEDIAN','HighUSD','Highest country median, USD'),
             ('PRICE SPREAD','SpreadUSD','High minus low, before fees'),
             ('MARKETS','Markets','Countries with a quoted price')])
    tip='{Family}   /   {Code}|{Market}   ·   {PriceUSD}|{Listings} listings   ·   {Sources} sources'
    b.sheet('Asking prices',b.panel(26,574,'Median asking price by market',
            'Select a market to highlight its listing count. Prices exclude adjustments for fees or condition.'),
            'Bar','PriceUSD','Market',['Family','Code','Listings','Sources'],label='PriceUSD',by='Benchmark',sort=('PriceUSD','ASC'),tip=tip)
    b.sheet('Listing coverage',b.panel(612,442,'How much evidence is there?',
            'Listings in the same price order. Several listings may come from a single source. Hover to check.'),
            'Bar','Listings','Market',['Family','Code','PriceUSD','Sources'],label='Listings',sort=('PriceUSD','ASC'),tip=tip,color=INK)
    b=Board(book,'Dealers','03 Dealers','How quickly do dealers mark listings sold?')
    b.text(264,89,775,44,'Two overlapping dealer groups follow new listings for 14 days. Compare rates within a model. Never add the samples together. Active stock uses a separate group.',10)
    b.text(26,153,1028,49,'  Select a family to follow it across charts. Dealer status alone cannot verify a transaction.',11,INK,True,WHITE)
    for name,x,f,title,helptext,fields,color,tip in [
        ('Wider sample',26,'WideRate','Wider sample','Share marked sold within 14 days.',['WideN','WideSold'],TEAL,
         '{Family}   /   wider|{WideSold} of {WideN} marked sold|14 days   ·   {WideRate}'),
        ('Stricter sample',372,'StrictRate','Stricter sample','Same 14 days, narrower source set.',['StrictN','StrictSold'],GOLD,
         '{Family}   /   stricter|{StrictSold} of {StrictN} marked sold|14 days   ·   {StrictRate}'),
        ('Inventory age',718,'Days','Active stock age','Median days still advertised.',['ActiveN'],INK,
         '{Family}   /   active|{Days} days   ·   {ActiveN} active listings')]:
        b.text(x,220,336,438,'',bg=WHITE)
        b.text(x+12,233,309,26,title,13,INK,True,WHITE)
        b.text(x+12,266,309,31,helptext,9,MUTED,False,WHITE)
        b.sheet(name,(x+6,300,324,346),'Bar',f,'Family',fields,label=f,tip=tip,color=color)
    b=Board(book,'Condition','04 Condition','Would you add 10% for an unworn Rolex?')
    b.text(264,89,775,48,'2023 archive   /   Each reference needs enough listings in both conditions. Change the minimum to see how the sample and its median move. 10% is an example threshold.',10)
    b.cards([('ELIGIBLE CODES','Eligible','Both groups meet the minimum'),
             ('HIGHER UNWORN','Positive','Codes with a positive gap'),
             ('TYPICAL GAP','TypicalPremium','Median across reference gaps'),
             ('ABOVE 10%','OverTen','Codes clearing the example rule')])
    tip='{Code}   /   {Premium}|Unworn   {UnwornUSD}   ·   {UnwornN} listings|Very good   {GoodUSD}   ·   {GoodN} listings'
    b.sheet('Condition dispersion',b.panel(26,574,'Unworn vs Very good',
            'One dot per code. Teal is above 10%, amber is at or below. Hover to inspect counts and asking prices.'),
            'Circle','GoodUSD','Premium',['Code','UnwornUSD','UnwornN','GoodN'],by='Threshold',tip=tip)
    b.sheet('Largest gaps',b.panel(612,442,'Ten largest observed gaps',
            'Select a bar to locate its dot. Check both sample sizes. Year and seller mix can differ.'),
            'Bar','Premium','Code',['GoodUSD','UnwornUSD','UnwornN','GoodN'],label='Premium',
            leaders=True,sort=('Premium','DESC'),tip=tip)
    book.save()


if __name__=='__main__':
    export()
    extracts()
    build()
