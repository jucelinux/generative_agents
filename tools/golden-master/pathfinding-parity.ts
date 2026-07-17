/**
 * Golden-master parity check: assert the TypeScript path finder (@ga/sim-core)
 * produces byte-identical routes to the original Python `path_finder.py` over
 * the real the_ville collision maze.
 *
 * Run:  node --import tsx tools/golden-master/pathfinding-parity.ts
 * Requires: python3 + numpy (requirements.txt) on PATH.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadMaze } from "@ga/sim-core/node";
import { pathFinder, type Coord } from "@ga/sim-core";

const here = fileURLToPath(new URL(".", import.meta.url));
const matrixDir = fileURLToPath(
  new URL(
    "../../environment/frontend_server/static_dirs/assets/the_ville/matrix",
    import.meta.url,
  ),
);

const maze = loadMaze(matrixDir);

/** Deterministically pick N free-tile start/end pairs spread across the map. */
function pickCases(n: number): { start: Coord; end: Coord }[] {
  const free: Coord[] = [];
  for (let y = 0; y < maze.mazeHeight; y += 3) {
    for (let x = 0; x < maze.mazeWidth; x += 3) {
      if (!maze.collision([x, y])) free.push([x, y]);
    }
  }
  const cases: { start: Coord; end: Coord }[] = [];
  // Pair tiles a fixed stride apart; keep the pairs within the wavefront's
  // 150-iteration cap so both engines exercise the same reachable regime.
  for (let i = 0; i < n; i++) {
    const a = free[(i * 37) % free.length]!;
    const b = free[(i * 37 + 11) % free.length]!;
    cases.push({ start: a, end: b });
  }
  return cases;
}

const cases = pickCases(40);

// Reference paths from the Python original.
const py = spawnSync("python3", [`${here}_ref_pathfinder.py`], {
  input: JSON.stringify({ cases }),
  encoding: "utf8",
});
if (py.status !== 0) {
  console.error("python reference failed:\n", py.stderr);
  process.exit(2);
}
const reference: number[][][] = JSON.parse(py.stdout).paths;

let mismatches = 0;
cases.forEach((c, i) => {
  const ts = pathFinder(maze.collisionMaze, c.start, c.end, maze.collisionBlockId);
  const ref = reference[i]!;
  const same =
    ts.length === ref.length &&
    ts.every((t, k) => t[0] === ref[k]![0] && t[1] === ref[k]![1]);
  if (!same) {
    mismatches++;
    console.error(
      `MISMATCH case ${i} start=${c.start} end=${c.end}: ` +
        `ts.len=${ts.length} py.len=${ref.length}`,
    );
  }
});

if (mismatches === 0) {
  console.log(`✓ pathfinding parity: ${cases.length}/${cases.length} routes identical to Python`);
} else {
  console.error(`✗ ${mismatches}/${cases.length} routes differ`);
  process.exit(1);
}
