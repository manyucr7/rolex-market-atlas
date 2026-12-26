"""Manual release of the historical Price Lab. Publish aggregate cells only."""
import json
from .price_lab import (ROOT, WEEKLY, MODELS, board, estimates, evaluate_model,
                        load_data, walk_forward, KEY)


def build():
    history, listings = load_data()
    weekly = walk_forward(history)
    model = evaluate_model(listings)
    if len(weekly)!=45 or len(listings)!=10146 or model['choice']!='Year blend':
        raise ValueError('Review this edition before changing the study.')
    catalog = json.loads((ROOT/'docs/assets/catalog.js').read_text()
                         .removeprefix('window.catalog=').strip().removesuffix(';'))
    names = {c:m for b,c,m,*_ in catalog if b=='Rolex'}
    fit = model['fit']
    values = estimates(model)
    cells = values[values.year_count>=5].copy()
    cells = cells.merge(fit.groupby(KEY).ask_usd.median().rename('base').reset_index(), on=KEY)
    cells['family'] = cells.reference.map(names)
    if len(cells)!=420 or cells.reference.nunique()!=78 or cells.isna().any().any():
        raise ValueError('Review public cell support or reference labels.')
    weekly['date'] = weekly.week_start.dt.strftime('%d %b')
    weekly['asof'] = weekly.updated.dt.strftime('%d %b %Y')

    def records(frame):
        return json.loads(frame.to_json(orient='records',double_precision=5))

    def ranks(rows, names):
        scores = board(rows,names).rename_axis('method').reset_index()
        return records(scores[['method','n','MAE','Median AE','MAPE']])

    public = dict(
        weeks=records(weekly[['item_name','date','asof','sample_size','ask_usd','phase',*WEEKLY]]),
        cells=records(cells[['reference','family','condition','production_year','year_count',
                             'comparables','estimate','base','low','high']]),
        weekly={s:ranks(weekly[weekly.phase==s],WEEKLY) for s in ('Validation','Test')},
        archive={s:ranks(model[s.lower()],MODELS) for s in ('Validation','Test')},
        coverage=model['coverage'])
    target = ROOT/'docs/assets/price-data.js'
    target.write_text('window.priceStudy='+json.dumps(public,allow_nan=False,
        separators=(',',':')).replace('<',r'\u003c')+';\n')


if __name__ == '__main__':
    build()
