"""
studio_v2.py — Prediction Studio V2
BC-PREDICTION-STUDIO-V2 | Maturity target: M3

12-persona Brier-calibrated swarm prediction studio.
Deterministic: no external calls. Brier scores persist in SQLite.

stdlib only. Python 3.11+.
"""

from __future__ import annotations

import json
import math
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


# ---------------------------------------------------------------------------
# Path resolution
# ---------------------------------------------------------------------------

def _repo_root() -> Path:
    candidate = Path(__file__).resolve().parent
    for _ in range(10):
        if (candidate / "CLAUDE.md").exists() or (candidate / ".git").exists():
            return candidate
        parent = candidate.parent
        if parent == candidate:
            break
        candidate = parent
    # Standalone fallback: the `runner` package's parent (repo root).
    return Path(__file__).resolve().parents[1]


REPO_ROOT: Path = _repo_root()
DEFAULT_DB_PATH: Path = REPO_ROOT / "data" / "brier_calibration.db"


# ---------------------------------------------------------------------------
# 12 Personas  (mirrors services/comms/prediction_swarm.py — authoritative list)
# ---------------------------------------------------------------------------

PERSONAS: list[str] = [
    "Founder",
    "CFO",
    "CMO",
    "Operator",
    "Skeptic",
    "Engineer",
    "Designer",
    "Customer",
    "Competitor",
    "Investor",
    "Press",
    "Mike-himself",
]

# Default priors — each persona starts with slightly different base rates
_PERSONA_BASE_RATES: dict[str, float] = {
    "Founder":      0.60,
    "CFO":          0.45,
    "CMO":          0.55,
    "Operator":     0.58,
    "Skeptic":      0.35,
    "Engineer":     0.52,
    "Designer":     0.50,
    "Customer":     0.48,
    "Competitor":   0.42,
    "Investor":     0.50,
    "Press":        0.53,
    "Mike-himself": 0.65,
}

# Persona horizon sensitivity: how much near vs. far horizon shifts estimate
_HORIZON_SENSITIVITY: dict[str, float] = {
    "Founder":      0.8,   # optimistic, confident in short horizon
    "CFO":          0.5,   # conservative
    "CMO":          0.65,
    "Operator":     0.75,
    "Skeptic":      0.3,   # heavy discount for near horizon hype
    "Engineer":     0.6,
    "Designer":     0.55,
    "Customer":     0.45,
    "Competitor":   0.4,
    "Investor":     0.60,
    "Press":        0.70,
    "Mike-himself": 0.85,
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


# ---------------------------------------------------------------------------
# Schema
# ---------------------------------------------------------------------------

_SCHEMA_SQL = """
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS predictions (
    prediction_id  TEXT PRIMARY KEY,
    question       TEXT NOT NULL,
    horizon_days   INTEGER NOT NULL,
    p_true         REAL NOT NULL,
    confidence     REAL NOT NULL,
    persona_votes  TEXT NOT NULL DEFAULT '{}',
    created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved       INTEGER NOT NULL DEFAULT 0,
    actual_outcome INTEGER,
    resolved_at    TEXT
);

CREATE TABLE IF NOT EXISTS brier_scores (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    persona        TEXT NOT NULL,
    prediction_id  TEXT NOT NULL,
    predicted_p    REAL NOT NULL,
    actual_outcome INTEGER,
    brier_score    REAL,
    recorded_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(prediction_id) REFERENCES predictions(prediction_id)
);

CREATE INDEX IF NOT EXISTS idx_brier_persona ON brier_scores(persona);
CREATE INDEX IF NOT EXISTS idx_brier_pid     ON brier_scores(prediction_id);
"""


# ---------------------------------------------------------------------------
# Dataclasses (manual, no dataclasses import needed — stdlib dicts)
# ---------------------------------------------------------------------------


# ---------------------------------------------------------------------------
# Core prediction engine
# ---------------------------------------------------------------------------

class PredictionStudioV2:
    """
    12-persona Brier-calibrated swarm prediction studio.

    Usage:
        studio = PredictionStudioV2()
        pred = studio.predict("Will X happen?", horizon_days=30)
        studio.record_outcome(pred["prediction_id"], actual_outcome=True)
        report = studio.get_calibration_report()
    """

    def __init__(self, db_path: str | Path | None = None) -> None:
        path = Path(db_path) if db_path else DEFAULT_DB_PATH
        path.parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(path), check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.executescript(_SCHEMA_SQL)
        self._conn.commit()

    def close(self) -> None:
        self._conn.close()

    def __enter__(self) -> "PredictionStudioV2":
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    # ------------------------------------------------------------------
    # Persona vote engine
    # ------------------------------------------------------------------

    def _persona_estimate(
        self,
        persona: str,
        question: str,
        horizon_days: int,
        brier_weight: float,
    ) -> float:
        """
        Deterministic persona estimate for a question.

        Components:
          1. Base rate for persona
          2. Horizon discount (longer horizon = more uncertainty)
          3. Keyword signal from question text
          4. Brier weight calibration (better calibrated personas get more influence)

        Returns p_true estimate 0.0-1.0.
        """
        base = _PERSONA_BASE_RATES.get(persona, 0.5)

        # Horizon: short ≤30d keeps base; longer horizons regress toward 0.5
        horizon_factor = max(0.0, 1.0 - (horizon_days - 30) / 365.0)
        sensitivity = _HORIZON_SENSITIVITY.get(persona, 0.5)
        horizon_adj = (base - 0.5) * sensitivity * horizon_factor + 0.5

        # Keyword signal
        q_lower = question.lower()
        positive_signals = ["will", "launch", "ship", "advance", "complete", "achieve", "succeed"]
        negative_signals = ["fail", "drop", "decline", "delay", "cancel", "miss"]
        pos_hits = sum(1 for w in positive_signals if w in q_lower)
        neg_hits = sum(1 for w in negative_signals if w in q_lower)
        keyword_adj = (pos_hits * 0.02 - neg_hits * 0.03)

        # Brier calibration: well-calibrated personas (lower Brier = better) get
        # moderate pull toward their estimate; new personas (weight=1.0) get neutral
        # Brier weight here is the inverse — higher = better calibrated
        brier_adj = (brier_weight - 1.0) * 0.02  # small nudge

        raw = horizon_adj + keyword_adj + brier_adj
        return round(min(0.97, max(0.03, raw)), 4)

    def _get_brier_weights(self) -> dict[str, float]:
        """
        Retrieve current Brier calibration weights per persona.
        Personas with more resolved predictions get higher weights.
        Falls back to 1.0 for personas with no history.
        """
        weights: dict[str, float] = {p: 1.0 for p in PERSONAS}
        try:
            rows = self._conn.execute(
                """
                SELECT persona,
                       COUNT(*) as n,
                       AVG(CASE WHEN brier_score IS NOT NULL THEN brier_score ELSE 0.25 END) as avg_bs
                  FROM brier_scores
                 WHERE actual_outcome IS NOT NULL
                 GROUP BY persona
                """
            ).fetchall()
            for row in rows:
                persona = row["persona"]
                n = row["n"]
                avg_bs = row["avg_bs"]
                # Brier score: lower = better. Weight = (1 - avg_bs) * log(n+1)
                weight = max(0.1, (1.0 - avg_bs) * math.log(n + 1, 10) * 2)
                weights[persona] = round(weight, 4)
        except Exception:
            pass
        return weights

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def predict(
        self,
        question: str,
        horizon_days: int = 30,
    ) -> dict[str, Any]:
        """
        Run the 12-persona swarm and return a calibrated prediction.

        Returns:
            {
                "prediction_id": str,
                "question": str,
                "horizon_days": int,
                "p_true": float,         # Brier-weighted ensemble estimate
                "confidence": float,     # confidence in the ensemble (std-dev based)
                "persona_votes": {persona: float, ...},
                "brier_weights": {persona: float, ...},
                "swarm_std": float,
                "created_at": str,
            }
        """
        if not question or not question.strip():
            raise ValueError("question must be a non-empty string")
        if horizon_days < 1:
            raise ValueError("horizon_days must be >= 1")

        brier_weights = self._get_brier_weights()
        persona_votes: dict[str, float] = {}

        for persona in PERSONAS:
            w = brier_weights.get(persona, 1.0)
            persona_votes[persona] = self._persona_estimate(
                persona, question, horizon_days, w
            )

        # Brier-weighted ensemble average
        weight_sum = sum(brier_weights.get(p, 1.0) for p in PERSONAS)
        p_true = sum(
            persona_votes[p] * brier_weights.get(p, 1.0) for p in PERSONAS
        ) / max(0.0001, weight_sum)
        p_true = round(min(0.97, max(0.03, p_true)), 4)

        # Confidence: 1 - stddev (low variance = high confidence)
        votes = list(persona_votes.values())
        mean_v = sum(votes) / len(votes)
        variance = sum((v - mean_v) ** 2 for v in votes) / len(votes)
        swarm_std = round(math.sqrt(variance), 4)
        confidence = round(max(0.10, 1.0 - swarm_std * 3.0), 4)

        prediction_id = str(uuid.uuid4())
        now = _now_iso()

        with self._conn:
            self._conn.execute(
                """
                INSERT INTO predictions
                    (prediction_id, question, horizon_days, p_true, confidence,
                     persona_votes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    prediction_id,
                    question,
                    horizon_days,
                    p_true,
                    confidence,
                    json.dumps(persona_votes),
                    now,
                ),
            )
            # Record pending brier scores (actual_outcome filled on resolve)
            for persona in PERSONAS:
                self._conn.execute(
                    """
                    INSERT INTO brier_scores
                        (persona, prediction_id, predicted_p, recorded_at)
                    VALUES (?, ?, ?, ?)
                    """,
                    (persona, prediction_id, persona_votes[persona], now),
                )

        return {
            "prediction_id": prediction_id,
            "question": question,
            "horizon_days": horizon_days,
            "p_true": p_true,
            "confidence": confidence,
            "persona_votes": persona_votes,
            "brier_weights": brier_weights,
            "swarm_std": swarm_std,
            "created_at": now,
        }

    def record_outcome(
        self,
        prediction_id: str,
        actual_outcome: bool,
    ) -> dict[str, Any]:
        """
        Record the actual outcome and update Brier scores for all personas.

        actual_outcome: True if the prediction came true, False otherwise.

        Returns per-persona Brier scores for this prediction.
        """
        row = self._conn.execute(
            "SELECT * FROM predictions WHERE prediction_id = ?",
            (prediction_id,),
        ).fetchone()
        if not row:
            raise KeyError(f"Prediction '{prediction_id}' not found.")

        outcome_int = 1 if actual_outcome else 0
        now = _now_iso()

        # Load persona votes
        try:
            persona_votes = json.loads(row["persona_votes"])
        except (json.JSONDecodeError, TypeError):
            persona_votes = {}

        brier_per_persona: dict[str, float] = {}
        for persona in PERSONAS:
            p = float(persona_votes.get(persona, row["p_true"]))
            # Brier score = (p - outcome)^2
            bs = round((p - outcome_int) ** 2, 4)
            brier_per_persona[persona] = bs
            with self._conn:
                self._conn.execute(
                    """
                    UPDATE brier_scores
                       SET actual_outcome = ?,
                           brier_score = ?
                     WHERE prediction_id = ? AND persona = ?
                    """,
                    (outcome_int, bs, prediction_id, persona),
                )

        # Mark prediction resolved
        with self._conn:
            self._conn.execute(
                """
                UPDATE predictions
                   SET resolved = 1,
                       actual_outcome = ?,
                       resolved_at = ?
                 WHERE prediction_id = ?
                """,
                (outcome_int, now, prediction_id),
            )

        ensemble_bs = round(
            (float(row["p_true"]) - outcome_int) ** 2, 4
        )
        return {
            "prediction_id": prediction_id,
            "actual_outcome": actual_outcome,
            "ensemble_brier_score": ensemble_bs,
            "persona_brier_scores": brier_per_persona,
            "resolved_at": now,
        }

    def get_prediction(self, prediction_id: str) -> dict | None:
        """Return a single prediction record."""
        row = self._conn.execute(
            "SELECT * FROM predictions WHERE prediction_id = ?",
            (prediction_id,),
        ).fetchone()
        if not row:
            return None
        d = dict(row)
        try:
            d["persona_votes"] = json.loads(d["persona_votes"])
        except (json.JSONDecodeError, TypeError):
            d["persona_votes"] = {}
        return d

    def get_calibration_report(self) -> dict[str, Any]:
        """
        Return per-persona Brier calibration stats.

        {
            "total_resolved": int,
            "personas": {
                persona: {
                    "n_resolved": int,
                    "mean_brier_score": float,
                    "calibration_grade": str,   # A/B/C/D/F
                }
            },
            "ensemble_mean_brier": float,
        }
        """
        total_resolved = self._conn.execute(
            "SELECT COUNT(*) FROM predictions WHERE resolved = 1"
        ).fetchone()[0]

        persona_stats: dict[str, dict] = {}
        for persona in PERSONAS:
            rows = self._conn.execute(
                """
                SELECT AVG(brier_score) as avg_bs, COUNT(*) as n
                  FROM brier_scores
                 WHERE persona = ? AND actual_outcome IS NOT NULL
                """,
                (persona,),
            ).fetchone()
            avg_bs = float(rows["avg_bs"] or 0.25)
            n = rows["n"] or 0
            # Grading: Brier score 0 = perfect, 1 = worst, 0.25 = random
            if avg_bs < 0.05:
                grade = "A"
            elif avg_bs < 0.10:
                grade = "B"
            elif avg_bs < 0.20:
                grade = "C"
            elif avg_bs < 0.30:
                grade = "D"
            else:
                grade = "F"
            persona_stats[persona] = {
                "n_resolved": n,
                "mean_brier_score": round(avg_bs, 4),
                "calibration_grade": grade,
            }

        # Ensemble mean
        ens_row = self._conn.execute(
            """
            SELECT AVG((p_true - actual_outcome) * (p_true - actual_outcome)) as ens_bs
              FROM predictions
             WHERE resolved = 1 AND actual_outcome IS NOT NULL
            """
        ).fetchone()
        ensemble_mean_brier = round(float(ens_row["ens_bs"] or 0.25), 4)

        return {
            "total_resolved": total_resolved,
            "personas": persona_stats,
            "ensemble_mean_brier": ensemble_mean_brier,
        }

    def list_predictions(self, resolved_only: bool = False, limit: int = 50) -> list[dict]:
        """Return recent predictions, optionally filtered to resolved only."""
        where = "WHERE resolved = 1" if resolved_only else ""
        rows = self._conn.execute(
            f"SELECT * FROM predictions {where} ORDER BY created_at DESC LIMIT ?",
            (limit,),
        ).fetchall()
        results = []
        for row in rows:
            d = dict(row)
            try:
                d["persona_votes"] = json.loads(d["persona_votes"])
            except (json.JSONDecodeError, TypeError):
                d["persona_votes"] = {}
            results.append(d)
        return results
