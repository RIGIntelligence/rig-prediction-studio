"""
Tests for PredictionStudioV2 — BC-PREDICTION-STUDIO-V2
Run: python3 -m pytest services/studios/prediction/tests/test_studio_v2.py -v
"""
from __future__ import annotations

import sys
from pathlib import Path

import pytest

# Repo root = parent of the `runner` package.
_REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(_REPO))

from runner.studio_v2 import PredictionStudioV2, PERSONAS


@pytest.fixture
def studio(tmp_path):
    db = tmp_path / "test_brier.db"
    s = PredictionStudioV2(db_path=str(db))
    yield s
    s.close()


# Test 1: All 12 personas are loaded
def test_personas_count():
    assert len(PERSONAS) == 12
    assert "Founder" in PERSONAS
    assert "Skeptic" in PERSONAS
    assert "Mike-himself" in PERSONAS


# Test 2: predict returns valid structure with p_true in [0, 1]
def test_single_predict(studio):
    pred = studio.predict("Will RIG reach $10k MRR by 2026-09-01?", horizon_days=90)
    assert 0.0 <= pred["p_true"] <= 1.0
    assert 0.0 <= pred["confidence"] <= 1.0
    assert len(pred["persona_votes"]) == 12
    assert pred["prediction_id"]
    assert pred["question"]
    assert pred["horizon_days"] == 90


# Test 3: swarm aggregation — votes are persona-specific, not all identical
def test_swarm_aggregation_diversity(studio):
    pred = studio.predict("Will the openclaw runtime advance to M4 by 2026-06-01?", horizon_days=14)
    votes = list(pred["persona_votes"].values())
    # Skeptic should be lower than Founder
    assert pred["persona_votes"]["Skeptic"] < pred["persona_votes"]["Founder"]
    # Not all votes are the same
    assert len(set(votes)) > 1


# Test 4: record_outcome stores Brier scores and marks prediction resolved
def test_record_outcome(studio):
    pred = studio.predict("Will X ship?", horizon_days=7)
    result = studio.record_outcome(pred["prediction_id"], actual_outcome=True)
    assert result["actual_outcome"] is True
    assert "ensemble_brier_score" in result
    assert 0.0 <= result["ensemble_brier_score"] <= 1.0
    assert len(result["persona_brier_scores"]) == 12

    # Prediction should now be marked resolved
    p = studio.get_prediction(pred["prediction_id"])
    assert p["resolved"] == 1
    assert p["actual_outcome"] == 1


# Test 5: calibration report returns per-persona stats
def test_calibration_report(studio):
    pred = studio.predict("Will Y fail?", horizon_days=30)
    studio.record_outcome(pred["prediction_id"], actual_outcome=False)
    report = studio.get_calibration_report()
    assert report["total_resolved"] == 1
    assert "personas" in report
    assert len(report["personas"]) == 12
    assert "ensemble_mean_brier" in report
    for p_name, stats in report["personas"].items():
        assert "mean_brier_score" in stats
        assert stats["calibration_grade"] in ("A", "B", "C", "D", "F")


# Test 6: invalid question raises ValueError
def test_predict_empty_question_raises(studio):
    with pytest.raises(ValueError, match="question"):
        studio.predict("", horizon_days=30)


# Test 7: invalid horizon raises ValueError
def test_predict_invalid_horizon_raises(studio):
    with pytest.raises(ValueError, match="horizon_days"):
        studio.predict("Valid question?", horizon_days=0)


# Test 8: record_outcome on unknown id raises KeyError
def test_record_outcome_unknown_raises(studio):
    with pytest.raises(KeyError):
        studio.record_outcome("nonexistent-id", actual_outcome=True)
