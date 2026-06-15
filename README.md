# RIG Calibrated Prediction Studio

**Offline probabilistic forecasting for business decisions — a 12-persona swarm produces a probability, then scores its own Brier calibration after the outcome resolves and re-weights itself so the next forecast is sharper.** No cloud, no API keys, deterministic, self-measuring.

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg) ![Python](https://img.shields.io/badge/python-3.10%2B-blue.svg) ![Node](https://img.shields.io/badge/node-zero--deps-blue.svg) ![Tests](https://img.shields.io/badge/runner%20tests-8%2F8%20passing-brightgreen.svg) ![Offline](https://img.shields.io/badge/runtime-offline%20%7C%20no%20keys-success.svg)

## The problem

Most "AI forecasting" is a single model emitting a confident number you can't check. There's no record of what it predicted, no second opinion, and — critically — nothing that ever circles back to ask *was it actually right?* A probability that never gets scored is just a vibe with a decimal point.

RIG Calibrated Prediction Studio is the opposite. It runs a **12-persona swarm** (Founder, CFO, CMO, Operator, Skeptic, Engineer, Designer, Customer, Competitor, Investor, Press, and Mike-himself), Brier-weights their votes into one ensemble probability, and **persists every prediction**. When the outcome resolves, the studio scores its own calibration and re-weights the personas — so the system that forecasts is the same system that grades itself, in a closed loop. The deterministic core runs entirely offline with **zero API keys**.

## Who it's for

- **Operators and founders** who make probabilistic bets ("will we ship by Q3?", "will this channel convert?") and want a defensible number plus a paper trail, not a one-shot guess.
- **Decision teams** that want a multi-perspective swarm — bull, bear, and skeptic in the same run — instead of one model's blind spot.
- **Anyone forecasting on sensitive data** who needs it to run **local-first, offline, no cloud, no keys** — your questions never leave the machine.

## What you get

- **12-persona forecasting swarm** — each persona votes a probability; votes are Brier-weighted into one ensemble with a swarm-std confidence band. Standalone CLI, stdlib-only, runs offline.
- **Brier self-calibration** — resolve an outcome and the studio scores itself (Brier, log-loss, 10-bucket calibration table) and re-weights the personas so better-calibrated voices get more influence.
- **Causal thesis trees + inversion tests** — the engine models *why* a forecast holds (pydantic schemas, Bayesian evidence updates) and supports inversion, not just a bare number.
- **Information-gap scoring** — ranks *what to go learn next* to most reduce uncertainty, and emits OmniScout-style collection tasks for it.
- **Market-prior extraction + reference-class base rates** — anchor estimates to prediction-market priors and base rates instead of pure intuition.
- **Research-grounded math** — the scoring foundation is derived from a structured review (518 papers screened → 189 eligible → **50 included**; Gneiting & Raftery 2007, Atanasov et al. 2017, Paleka et al. 2024).
- **Zero-dependency Node kernel** — pure Brier/log-loss/calibration math + a JSONL prediction store with a passing smoke test, for embedding the scoring layer anywhere.
- **Next.js cockpit scaffold** — forecasts, scenarios, calibration, and predictions pages with a probability gauge and calibration charts.

## Quickstart

No keys, no network — clone and run one real command:

```bash
# 1. clone
git clone <your-repo-url> rig-prediction-studio
cd rig-prediction-studio

# 2. make a forecast (real 12-persona swarm, fully offline)
python -m runner predict --question "RIG ships V21 by 2026-06-30" --horizon 30

# 3. later, resolve it — the studio scores itself and re-calibrates
python -m runner record-outcome --id <prediction_id> --outcome 1

# 4. read the calibration report
python -m runner calibration
```

That's the whole loop: **predict → resolve → self-score → re-weight**. Predictions persist to a repo-local SQLite db between runs.

## What it is — four layers, one capability

```
            ┌── engine/  Python "brain": scoring rules, Bayesian update, ensembles,
            │            market priors, causal thesis trees, information-gap scoring
question ─▶ ├── runner/  12-persona swarm → Brier-weighted ensemble → SQLite, self-scoring
            ├── kernel/  zero-dep Node math: Brier, log-loss, 10-bucket calibration, store
            └── ui/      Next.js cockpit: forecasts · scenarios · calibration · predictions
```

- **engine/** (Python) — the research-derived brain. `core.py` (pydantic schemas, Bayesian updating, evidence updates, causal thesis trees), `scoring.py` (Brier, log, interval, calibration error, information-gap), `ensemble.py`, `priors.py` (prediction-market priors), `missing_info.py` (ranks what to go learn next + emits OmniScout collection tasks).
- **runner/** (PredictionStudioV2, stdlib-only) — the 12-persona swarm. Each persona votes; votes are Brier-weighted into an ensemble; predictions persist in SQLite; resolving an outcome re-weights the personas. Standalone CLI included.
- **kernel/** (Node, zero deps) — pure scoring math + a JSONL prediction store with a passing smoke test.
- **ui/** (Next.js / React) — forecast/scenario/calibration/predictions pages, ProbabilityGauge, calibration charts.

## What it currently has (verified working)

- ✅ `python -m runner predict --question "…" --horizon 30` — runs the real 12-persona swarm, returns `p_true`, `confidence`, per-persona votes, swarm std; persists to SQLite.
- ✅ `python -m runner record-outcome --id … --outcome 1` — resolves a prediction and updates Brier weights.
- ✅ `python -m runner calibration` / `list` — calibration report + history.
- ✅ Runner test suite: **8/8 pass**.
- ✅ Kernel smoke test passes — Brier, log-loss, 10-bucket calibration table, open/closed/expired bucketing, JSONL store (repo-local, `PREDICTION_STORE_DIR` override).
- ✅ Engine: all modules import; full scoring-rule + Bayesian-update + information-gap library.
- ✅ Next.js UI scaffold (forecasts/scenarios/calibration/predictions).
- ✅ Optional RIG-mesh integration (`runner/integrations/mesh_studio.py`) for routing forecasts across a fleet — imported best-effort, absent gracefully.

## Roadmap — not yet production-proven

These are honest gaps, not shipped features. See `docs/capability-gap-backlog.md` and `docs/scraping-data-plan.md`.

- ❌ **No live data ingestion** — persona estimates are heuristic; there's no feed from real prediction markets (Metaculus, Polymarket, Manifold) to anchor priors. (See `docs/scraping-data-plan.md`.)
- ❌ **Consensus techniques only partially implemented** — of the 50 included papers, several methods are still missing: extremizing/recalibration transforms, hierarchical/temporal aggregation, adversarial collaboration, performance-weighted (not just Brier-weighted) ensembling. (See `docs/capability-gap-backlog.md`.)
- ❌ Engine, kernel, and runner are **three parallel scorers** not yet unified behind one interface (Python pydantic brain vs Node JSONL kernel vs stdlib SQLite runner).
- ❌ UI is a scaffold — not yet wired to the runner's SQLite or the kernel's JSONL store.
- ❌ No automated outcome resolution (manual `record-outcome`); no resolver that watches markets/news.
- ❌ No backtest harness over historical resolved questions to measure real calibration.

## Running tests

```bash
# runner swarm + calibration tests
python -m pytest runner/tests -q

# kernel math smoke test (Brier, log-loss, calibration, store)
cd kernel && node test.mjs
```

Expected: `8 passed` for the runner; `Smoke test passed.` for the kernel.

## Layout

```
engine/    Python research brain (scoring, ensembles, priors, missing-info)
kernel/    zero-dep Node Brier/calibration math + JSONL store
runner/    PredictionStudioV2 swarm + standalone CLI
  integrations/mesh_studio.py   optional RIG-mesh routing
ui/        Next.js cockpit
cards/     the 1000x build card
docs/      capability + scraping/data plans
LICENSE    MIT
```

## Configuration

The deterministic core (engine, kernel, runner) needs **no keys** and runs offline. Copy
`.env.example` to `.env` only if you want to wire optional, roadmap-stage live data
backends (prediction markets, research enrichment) or the Next.js UI. The prediction
store defaults to a repo-local path; override it with `PREDICTION_STORE_DIR`.

## Provenance

This studio was extracted on 2026-06-02 from four internal RIG sources where the
forecasting capability had been scattered (an engine, a kernel, a UI, and a runner),
and unified here into one offline-first repo. The `runner/` directory is the real,
working entry point for the swarm.

## License

MIT — see [LICENSE](LICENSE).
