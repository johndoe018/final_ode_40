"""Re-run the offline math checks and verify the committed bank inventory."""

from collections import Counter
import json
from pathlib import Path
import subprocess
import sys


ROOT = Path(__file__).resolve().parent.parent


def validate(script, *arguments):
    subprocess.run(
        [sys.executable, str(ROOT / "scripts" / script), *arguments],
        cwd=ROOT,
        check=True,
    )


def read_data(name):
    return json.loads((ROOT / "src" / "data" / name).read_text(encoding="utf-8"))


def main():
    validate("scalar_bank.py", "--check")
    validate("system_bank.py", "--check")
    validate("sign_drills.py", "--check")
    validate("formula_examples.py")

    problems = read_data("scalar.json") + read_data("systems.json")
    drills = read_data("drills.json")
    expected_topics = {
        "first-order": 25,
        "theory": 20,
        "homogeneous": 25,
        "coefficients": 35,
        "scalar-variation": 20,
        "matrices": 10,
        "systems": 25,
        "fundamental": 20,
    }
    assert Counter(problem["topic"] for problem in problems) == expected_topics
    assert Counter(problem["source"]["style"] for problem in problems) == {"Zill": 126, "Boyce": 54}
    assert Counter(problem["verification"] for problem in problems) == {"symbolic": 172, "manual": 8}
    assert len(drills) == 32
    assert len({item["id"] for item in problems + drills}) == 212
    print("180 original practice problems (172 symbolic, 8 manual), 32 symbolic sign drills.")


if __name__ == "__main__":
    main()
