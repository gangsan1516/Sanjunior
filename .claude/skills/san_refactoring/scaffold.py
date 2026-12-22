"""Run the san_clean scaffold on a feature folder before moving its legacy code.

Usage: python .claude/skills/san_refactoring/scaffold.py --target backend/spokes/<feature>
"""

from __future__ import annotations

import runpy
from pathlib import Path

SAN_CLEAN = Path(__file__).resolve().parent.parent / "san_clean" / "scripts" / "scaffold.py"

if __name__ == "__main__":
    runpy.run_path(str(SAN_CLEAN), run_name="__main__")
