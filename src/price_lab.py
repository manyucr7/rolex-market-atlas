"""Phase 7. Known-code historical asks and a separate walk-forward exercise."""
import math
import duckdb
import numpy as np
import pandas as pd

from .database import DB, ROOT
from .inference import model_cohort, design, fit_log_model, make_folds

KEY = ["reference", "condition"]
MODELS = ["Reference", "Condition", "Year blend", "Log linear"]
WEEKLY = ["Last week", "Median of 3", "Mean of 3"]


def load_data():
    sql = (ROOT / "sql/07_history.sql").read_text()
    with duckdb.connect(str(DB), read_only=True) as db:
        first, second = db.extract_statements(sql)
        history = db.execute(first).df()
        listings = db.execute(second).df()
    return history, model_cohort(listings)


def walk_forward(history):
    """At each forecast origin, re-use only observations available by the previous week."""
    x = history.sort_values(["slug", "week_start"]).reset_index(drop=True).copy()
    if x.empty or x.duplicated(["slug","week_start"]).any() or x.isna().any().any():
        raise ValueError("Missing or repeated weekly data")
    if (x.low_sample | x.stale_source | (x.sample_size < 10) | (x.ask_usd <= 0)).any():
        raise ValueError("Review the flagged data before forecasting")
    weeks = pd.date_range(x.week_start.min(), x.week_start.max(), freq="W-MON")
    if len(weeks) < 6 or any(list(g.week_start) != list(weeks) for _,g in x.groupby("slug")):
        raise ValueError("Need a complete panel of at least six consecutive weeks")
    x["week"] = x.week_start.dt.strftime("%G-W%V")
    if not x.updated.dt.tz_convert("UTC").dt.strftime("%G-W%V").eq(x.week).all():
        raise ValueError("A price was reported outside its assigned week")
    series = x.groupby("slug").ask_usd
    x["Last week"] = series.shift(1)
    for method, name in [("median", "Median of 3"), ("mean", "Mean of 3")]:
        x[name] = series.transform(lambda y: y.shift(1).rolling(3).agg(method))
    x["phase"] = np.select([x.week_start < weeks[3], x.week_start >= weeks[-2]],
                           ["History", "Test"], default="Validation")
    return x


def metrics(actual, predicted):
    a, p = np.asarray(actual, float), np.asarray(predicted, float)
    if (a.shape != p.shape or not a.size or not np.isfinite(a).all()
            or not np.isfinite(p).all() or (a <= 0).any()):
        raise ValueError("Need paired finite observations with positive targets")
    err = np.abs(p-a)
    return {"n":len(a), "MAE":err.mean(), "Median AE":np.median(err),
            "P90 AE":np.quantile(err, .9), "RMSE":np.sqrt(np.mean(err**2)),
            "MAPE":100*np.mean(err/a), "Bias":np.mean(p-a)}


def board(rows, names):
    return pd.DataFrame({name:metrics(rows.ask_usd,rows[name]) for name in names}).T.sort_values("MAE",kind="stable")


def split(rows, seed=713):
    """Preserve all known code/condition pairs. No fitting on calibration or test outcomes."""
    data = rows.reset_index(drop=True).copy()
    data["phase"] = "Fit"
    rng = np.random.default_rng(seed)
    for pos in data.groupby(KEY,sort=True).indices.values():
        n = max(2, round(len(pos)*.15))
        if len(pos)-2*n < 4:
            raise ValueError("Too few observations for four internal folds")
        order = rng.permutation(pos)
        data.loc[order[:n],"phase"] = "Test"
        data.loc[order[n:2*n],"phase"] = "Calibration"
    return tuple(data[data.phase == phase].reset_index(drop=True)
                 for phase in ("Fit","Calibration","Test"))


def predict(train, query):
    """Estimate known reference-condition combinations. No target field is read from query."""
    def lookup(values, keys):
        return values.reindex(pd.MultiIndex.from_frame(query[keys])).to_numpy()
    out = pd.DataFrame(index=query.index)
    out["Reference"] = query.reference.map(train.groupby("reference").ask_usd.median())
    out["Condition"] = lookup(train.groupby(KEY).ask_usd.median(), KEY)
    if out.isna().any().any():
        raise ValueError("No comparable watches in training")
    by = KEY + ["production_year"]
    same_year = train.groupby(by).ask_usd.agg(["size","median"])
    count = np.nan_to_num(lookup(same_year["size"], by))
    annual = lookup(same_year["median"], by)
    # Ten is fixed before validation. Thin year groups lean toward their condition median.
    out["Year blend"] = out["Condition"] + count/(count+10)*np.nan_to_num(annual-out["Condition"])
    beta = fit_log_model(train)
    out["Log linear"] = np.exp(design(query).reindex(columns=beta.index,fill_value=0) @ beta)
    return out


def validate(fit):
    folds = make_folds(fit, k=4, seed=701)
    predictions = []
    for i in range(4):
        held = fit[folds == i].copy()
        held[MODELS] = predict(fit[folds != i],held[KEY+["production_year"]])
        held["fold"] = i+1
        predictions.append(held)
    return pd.concat(predictions).sort_index()


def evaluate_model(rows, level=.80):
    fit, cal, test = split(rows)
    valid = validate(fit)
    ranking = board(valid, MODELS)
    choice = ranking.index[0]
    for group in (cal,test):
        group[MODELS] = predict(fit,group[KEY+["production_year"]])
    # Split calibration uses relative error divided by predicted price, distinct from MAPE.
    scores = np.abs(cal.ask_usd / cal[choice] - 1)
    k = math.ceil((len(scores)+1)*level)
    if k < 1 or k > len(scores):
        raise ValueError("Unsupported coverage level")
    radius = float(np.sort(scores)[k-1])
    test["low"] = test[choice] * (1-radius)
    test["high"] = test[choice] * (1+radius)
    test["covered"] = test.ask_usd.between(test.low,test.high)
    return dict(fit=fit, calibration=cal, test=test, validation=valid, choice=choice,
                ranking=ranking, radius=radius, coverage=test.covered.mean(), level=level)


def estimates(result):
    fit, choice = result["fit"], result["choice"]
    cells = fit.groupby(KEY).ask_usd.size().rename("comparables").reset_index()
    if choice in ("Year blend","Log linear"):
        cells = fit.groupby(KEY+["production_year"]).ask_usd.size().rename("year_count").reset_index().merge(cells,on=KEY)
    cells["estimate"] = predict(fit,cells)[choice]
    cells["low"] = cells.estimate*(1-result["radius"])
    cells["high"] = cells.estimate*(1+result["radius"])
    return cells


if __name__ == "__main__":
    history, rows = load_data()
    weekly = walk_forward(history)
    for phase in ("Validation","Test"):
        print(phase, board(weekly[weekly.phase == phase], WEEKLY).round(3))
    result = evaluate_model(rows)
    print(result["ranking"].round(3))
    print(result["choice"],result["radius"],result["coverage"])
    print(board(result["test"], MODELS).round(3))
    print(estimates(result).query("reference == '126710BLRO'"))
