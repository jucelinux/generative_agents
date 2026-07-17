"""
Golden-master reference: compute path_finder routes over the real the_ville
collision maze using the ORIGINAL Python implementation, for a set of cases
provided as JSON on stdin. Prints the resulting paths as JSON on stdout.

Used by pathfinding-parity.ts to assert the TypeScript port produces identical
routes. Requires numpy (already in requirements.txt).

Usage:
  echo '{"cases": [{"start":[73,14],"end":[76,16]}]}' \\
    | python3 tools/golden-master/_ref_pathfinder.py
"""
import sys, os, csv, json

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "reverie", "backend_server"))
import path_finder as pf  # noqa: E402

MATRIX = os.path.join(
    HERE, "..", "..", "environment", "frontend_server",
    "static_dirs", "assets", "the_ville", "matrix",
)
WIDTH = 140
COLLISION_ID = "32125"


def load_grid(rel):
    with open(os.path.join(MATRIX, rel)) as f:
        row = [c.strip() for c in next(csv.reader(f))]
    return [row[i:i + WIDTH] for i in range(0, len(row), WIDTH)]


def main():
    grid = load_grid("maze/collision_maze.csv")
    payload = json.load(sys.stdin)
    out = []
    for case in payload["cases"]:
        start = tuple(case["start"])
        end = tuple(case["end"])
        path = pf.path_finder(grid, start, end, COLLISION_ID)
        out.append([list(p) for p in path])
    json.dump({"paths": out}, sys.stdout)


if __name__ == "__main__":
    main()
