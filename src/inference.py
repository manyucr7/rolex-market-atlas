"""Small, reproducible teaching tools for the Phase 4 watch study."""
from math import comb

import numpy as np
import pandas as pd

DRAWS = 20_000
SEED = 42


def condition_pairs(rows, minimum=20):
    """One pair per reference within Rolex. Missing sides have size zero."""
    grouped = rows.groupby(["reference", "condition"]).ask_usd
    counts = grouped.size().unstack(fill_value=0).reindex(
        columns=["Unworn", "Very good"], fill_value=0)
    prices = grouped.median().unstack().reindex(columns=counts.columns)
    pairs = prices.join(counts.add_prefix("n_")).loc[counts.min(axis=1) >= minimum].copy()
    pairs["gap_pct"] = 100 * (pairs["Unworn"] / pairs["Very good"] - 1)
    return pairs.sort_index()


def finite_vector(values):
    x = np.asarray(values, dtype=float)
    if x.ndim != 1 or not x.size or not np.isfinite(x).all():
        raise ValueError("Supply a nonempty, finite one-dimensional sample.")
    return x


def sign_test(gaps, threshold=0):
    """Exact two-sided sign test. Ties to floating-point precision are omitted."""
    delta = finite_vector(gaps) - threshold
    tied = np.isclose(delta, 0, rtol=0, atol=1e-10)
    n = int((~tied).sum())
    if n == 0:
        raise ValueError("Every observation is tied at the threshold.")
    above = int((delta[~tied] > 0).sum())
    smaller = min(above, n - above)
    tail = sum(comb(n, j) for j in range(smaller + 1)) / 2**n
    return {"above": above, "below": n - above, "ties": int(tied.sum()),
            "two_sided_p": min(1.0, 2 * tail)}


def bootstrap_medians(values, draws=DRAWS, seed=SEED):
    """Resample complete reference gaps and return one median per draw."""
    x = finite_vector(values)
    rng = np.random.default_rng(seed)
    return np.median(rng.choice(x, size=(draws, len(x))), axis=1)


def bootstrap_condition_gap(unworn, very_good, draws=DRAWS, seed=SEED):
    """One reference. Resample listings independently *within* each condition."""
    rng = np.random.default_rng(seed)

    def resample(values):
        x = finite_vector(values)
        if (x <= 0).any():
            raise ValueError("Expected positive asking prices.")
        return np.median(rng.choice(x, size=(draws, len(x))), axis=1)

    return 100 * (resample(unworn) / resample(very_good) - 1)


def family_bootstrap(pairs, draws=DRAWS, seed=SEED):
    """Resample Rolex families, carrying all the family's matched codes together."""
    if pairs.model.isna().any():
        raise ValueError("Every pair needs a model family.")
    groups = [finite_vector(g.gap_pct) for _, g in pairs.groupby("model", sort=True)]
    rng = np.random.default_rng(seed)
    samples = rng.integers(len(groups), size=(draws, len(groups)))
    return np.array([np.median(np.concatenate([groups[i] for i in draw])) for draw in samples])


def model_cohort(rows, minimum=10):
    """2018–2023, recorded years only. Keep one copy of each visible input/price tuple."""
    keep = (~rows.repeat_after_first & ~rows.year_approximate
            & rows.production_year.between(2018, 2023))
    keys = ["reference", "condition", "production_year", "ask_usd"]
    sample = rows.loc[keep, keys].drop_duplicates().sort_values(keys).reset_index(drop=True)
    eligible = condition_pairs(sample, minimum).index
    return sample.loc[sample.reference.isin(eligible)].reset_index(drop=True)


def make_folds(rows, k=5, seed=SEED):
    """Stratify within reference and condition so known codes occur on both sides."""
    rng = np.random.default_rng(seed)
    fold = np.full(len(rows), -1, dtype=int)
    for positions in rows.groupby(["reference", "condition"], sort=True).indices.values():
        if len(positions) < k:
            raise ValueError("Not enough examples in a reference-condition group.")
        fold[rng.permutation(positions)] = np.arange(len(positions)) % k
    if (fold < 0).any():
        raise ValueError("Missing group keys.")
    return fold


def design(rows):
    """One intercept per code plus a shared unworn indicator and year slope."""
    codes = pd.get_dummies(rows.reference, dtype=float)
    return codes.assign(unworn=rows.condition.eq("Unworn").astype(float),
                        year=rows.production_year.astype(float) - 2020)


def fit_log_model(training):
    x = design(training)
    beta, _, rank, _ = np.linalg.lstsq(x.to_numpy(), np.log(training.ask_usd), rcond=None)
    if rank != x.shape[1]:
        raise ValueError("Some model coefficients cannot be estimated separately.")
    return pd.Series(beta, index=x.columns)


def evaluate(rows, k=5, seed=SEED):
    """Predict each row from the other folds. Fit all three methods on identical training sets."""
    out = rows.reset_index(drop=True).copy()
    out["fold"] = make_folds(out, k, seed)
    for i in range(k):
        mask = out.fold.eq(i)
        train, test = out.loc[~mask], out.loc[mask]
        out.loc[mask, "ref_median"] = test.reference.map(train.groupby("reference").ask_usd.median())
        keys = ["reference", "condition"]
        medians = train.groupby(keys).ask_usd.median()
        out.loc[mask, "condition_median"] = medians.reindex(pd.MultiIndex.from_frame(test[keys])).to_numpy()
        beta = fit_log_model(train)
        x = design(test).reindex(columns=beta.index, fill_value=0)
        out.loc[mask, "log_model"] = np.exp(x @ beta)
    if out[["ref_median", "condition_median", "log_model"]].isna().any().any():
        raise ValueError("A test row lacks a prediction.")
    return out
