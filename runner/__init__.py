"""RIG Prediction Studio — runner package.

Primary entry: PredictionStudioV2 (stdlib-only, deterministic, SQLite-backed
12-persona Brier-calibrated swarm). Self-contained — no monorepo dependency.

The mesh-coupled v1 (integrations.mesh_studio.PredictionStudio) requires the
RIG mesh (services.ops.jake_mesh_runtime) and is imported best-effort.
"""
from .studio_v2 import PredictionStudioV2

__all__ = ["PredictionStudioV2"]

try:  # optional — only importable inside the RIG monorepo
    from .integrations.mesh_studio import PredictionStudio  # noqa: F401

    __all__.append("PredictionStudio")
except Exception:  # pragma: no cover - mesh runtime absent in standalone repo
    PredictionStudio = None  # type: ignore[assignment]
