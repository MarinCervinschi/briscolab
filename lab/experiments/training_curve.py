"""The scores a `briscolab-ppo` run printed while it trained, as JSON for the Lab.

    uv run python experiments/training_curve.py runs/<run> <log> [nth] > training/<name>.json

A night's log holds several runs one after the other; the nth starts at the nth line of update 10.
"""

import json
import re
import sys
from pathlib import Path

LINE = re.compile(
    r"update (\d+) · ([\d,]+) games · (\d+) min · score/hard ([\d.]+)(?: · score/pimc ([\d.]+))?"
)


def curve(log: str, nth: int) -> list[list[float | None]]:
    runs: list[list[list[float | None]]] = []
    for line in log.splitlines():
        match = LINE.match(line)
        if not match:
            continue
        update, games, minutes, hard, pimc = match.groups()
        if int(update) == 10:
            runs.append([])
        runs[-1].append(
            [
                int(update),
                int(games.replace(",", "")),
                int(minutes),
                float(hard),
                float(pimc) if pimc else None,
            ]
        )
    return runs[nth]


if __name__ == "__main__":
    run_dir, log = Path(sys.argv[1]), Path(sys.argv[2])
    nth = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    run = json.loads((run_dir / "config.json").read_text())
    json.dump(
        {
            "run": run_dir.name,
            **run,
            # A score is the network's, per duplicate deal, on the run's evaluation deals.
            "columns": ["update", "games", "minutes", "hard", "pimc"],
            "evals": curve(log.read_text(), nth),
        },
        sys.stdout,
        separators=(",", ":"),
    )
    print()
