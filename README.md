# RIG Prediction Studio

**An offline 12-persona forecasting swarm that produces a probability, stores it, and then scores its own Brier calibration after the outcome resolves — re-weighting itself so the next forecast is sharper.**

![License](https://img.shields.io/badge/teaser-public%20%7C%20source%20private-blue.svg)
![Tests](https://img.shields.io/badge/runner%20tests-8%2F8%20passing-brightgreen.svg)
![Runtime](https://img.shields.io/badge/runtime-offline%20%7C%20no%20API%20keys-success.svg)
![Deps](https://img.shields.io/badge/Node%20kernel-zero%20deps-blue.svg)
![Status](https://img.shields.io/badge/status-request%20access-orange.svg)

> This is the **public teaser**. It shows you exactly what the product does and proves it with real output. The complete, production source lives in a private repo — see [Get full access](#get-full-access).

---

## The problem

Most "AI forecasting" is one model emitting a confident number you can't check. There's no second opinion, no record of what was actually predicted, and — the part that matters — nothing ever circles back to ask *was it right?* A probability that never gets scored is a vibe with a decimal point. You make the bet, the number disappears, and you never find out whether the thing that gave you 70% is calibrated or just loud.

It also usually runs in the cloud. So the questions you'd most want to forecast — the sensitive internal ones, the "will this deal close," the "will we make payroll runway" — are exactly the ones you can't send to someone else's API.

## What it does

Ask it a question about the future. A **12-persona swarm** (Founder, CFO, CMO, Operator, Skeptic, Engineer, Designer, Customer, Competitor, Investor, Press, and Mike-himself) each votes a probability. Those votes are Brier-weighted into a single ensemble probability with a swarm-standard-deviation confidence band, and the whole prediction is **persisted to disk**.

When the outcome resolves, you record it — and the studio scores itself: ensemble Brier, per-persona Brier, calibration grade. Then it re-weights the personas so the better-calibrated voices get more influence on the next run. The system that forecasts is the same system that grades itself, in a closed loop.

- **12-persona swarm → one ensemble probability** with a confidence band, not a single model's blind spot.
- **Brier self-scoring** — resolve an outcome and it grades itself and every persona.
- **Self-re-weighting** — calibrated voices gain influence; loud-and-wrong voices lose it.
- **Local-first, offline, zero API keys** — your questions never leave the machine.
- **Causal thesis trees + inversion** — models *why* a forecast holds, not just the number.
- **Information-gap scoring** — ranks what to go learn next to most reduce uncertainty.
- **Market-prior + reference-class anchoring** — pin estimates to base rates instead of pure intuition.
- **Zero-dependency Node kernel** — embeddable Brier / log-loss / calibration math + a JSONL store.

The forecasting math isn't hand-waved. It's derived from a structured research review: **518 papers screened → 189 eligible → 50 included** (Gneiting & Raftery 2007 on strictly proper scoring rules; Atanasov et al. 2017 on prediction markets vs polls; Paleka et al. 2024). Those citations are in the source, not just the pitch.

## Proof

Every number below is from running the real repo, not a mockup.

**The test suite passes — for real:**

```
$ python -m pytest runner/tests -q
........                                                  [100%]
8 passed in 0.12s

$ cd kernel && node test.mjs
Smoke test passed.
```

That's **8/8 runner tests** (the swarm + calibration logic) and the **zero-dep Node kernel smoke test** (Brier, log-loss, 10-bucket calibration table, open/closed/expired bucketing, JSONL store).

**A real forecast, fully offline, no keys, no network:**

```
$ python -m runner predict --question "RIG ships V21 by 2026-06-30" --horizon 14
{
  "p_true": 0.5393,
  "confidence": 0.85,
  "persona_votes": {
    "Founder": 0.6035, "CFO": 0.4939, "CMO": 0.5539, "Operator": 0.5826,
    "Skeptic": 0.473,  "Engineer": 0.5325, "Designer": 0.52, "Customer": 0.5106,
    "Competitor": 0.4866, "Investor": 0.52, "Press": 0.5419, "Mike-himself": 0.6531
  },
  "swarm_std": 0.05,
  "created_at": "2026-06-16T22:52:10Z"
}
```

Twelve distinct votes, one ensemble `p_true`, a real swarm-std band — and it persisted to a local SQLite db.

**The loop closing — it scores itself after the outcome resolves:**

```
$ python -m runner record-outcome --id 8f192c33... --outcome 1
{
  "actual_outcome": 1,
  "ensemble_brier_score": 0.2122,
  "persona_brier_scores": { "Founder": 0.1572, "CFO": 0.2561, "CMO": 0.199, ... }
}

$ python -m runner calibration
{
  "total_resolved": 1,
  "personas": {
    "Founder":  { "mean_brier_score": 0.1572, "calibration_grade": "C" },
    "CFO":      { "mean_brier_score": 0.2561, "calibration_grade": "D" },
    "Operator": { "mean_brier_score": 0.1742, "calibration_grade": "C" },
    ...
  }
}
```

The Skeptic and CFO took the Brier hit for being too low on a question that resolved true; the Founder and Operator scored best. That's the re-weighting signal feeding the next run.

**By the numbers:**

| | |
|---|---|
| Personas in the swarm | **12** |
| Runner tests passing | **8 / 8** |
| Node kernel dependencies | **0** |
| Python engine | **~961 LOC** (scoring, Bayesian update, ensembles, priors, info-gap) |
| Node kernel | **~849 LOC** (Brier / log-loss / calibration / JSONL store) |
| Research review | **518 → 189 → 50** papers |
| API keys required to forecast | **0** |
| Network calls to forecast | **0** |

## Who it's for

- **Operators and founders** who make probabilistic bets — "will we ship by Q3?", "will this channel convert?" — and want a defensible number plus a paper trail, not a one-shot guess.
- **Decision teams** who want bull, bear, and skeptic in the same run instead of one model's confident blind spot.
- **Anyone forecasting on sensitive data** who needs it to run local-first, offline, no cloud, no keys.
- **Engineers** who want an embeddable, zero-dependency calibration kernel to bolt scoring onto their own system.

## A peek

This is the shape of the loop — `predict → resolve → self-score → re-weight` — running entirely on your machine:

```bash
# 1. make a forecast (real 12-persona swarm, fully offline)
python -m runner predict --question "RIG ships V21 by 2026-06-30" --horizon 30

# 2. later, when you know the answer, resolve it
python -m runner record-outcome --id <prediction_id> --outcome 1

# 3. read the calibration report — the studio scored itself and re-weighted
python -m runner calibration
```

And one real persona definition from the swarm — twelve of these, each with its own base rate and confidence, vote on every question:

```python
PERSONAS = [
    "Founder", "CFO", "CMO", "Operator", "Skeptic", "Engineer",
    "Designer", "Customer", "Competitor", "Investor", "Press", "Mike-himself",
]

# each persona starts with a slightly different prior — the Skeptic is bearish,
# the Founder is optimistic on short horizons — and Brier-scoring moves the weights
_PERSONA_BASE_RATES = {
    "Founder": 0.60, "CFO": 0.45, "Skeptic": 0.35, "Operator": 0.58, ...
}
```

That's the public peek. The full ensemble math, the Bayesian evidence-update engine, the causal thesis trees, the information-gap ranker, the prediction-market prior extractor, and the Next.js cockpit are in the private repo.

## Get full access

This public repo is the teaser. The complete, production source lives in a private repo.

**Want it?** ⭐ Star this repo, then email **mike@rodgersintelligence.com** or DM **Mike Rodgers** on LinkedIn — say which product and your use case. You'll get pricing + a private-repo invite.
