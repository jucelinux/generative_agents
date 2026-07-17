/**
 * Deterministic path finding, ported 1:1 from the original
 * `reverie/backend_server/path_finder.py`. This is the fidelity-critical piece
 * of M1: given the same collision maze it must produce the exact same routes as
 * the Python engine (verified by tools/golden-master).
 *
 * Coordinates are `[x, y]` (tile units) at the public boundary, matching the
 * rest of the codebase. Internally the wavefront works in `[row, col]` = `[y,
 * x]`, exactly like the Python `path_finder` which swaps at the edges.
 */

export type Coord = [number, number];

/**
 * Breadth-first "wavefront" flood fill + backtrace. Port of `path_finder_v2`.
 * `a` is the collision grid indexed `[row][col]`; a cell equal to
 * `collisionBlockChar` is impassable. `start`/`end` are `[row, col]`.
 *
 * NOTE: the original caps the flood fill at 150 iterations (`except_handle`);
 * we keep that cap for exact behavioral parity, including its edge cases.
 */
export function pathFinderV2(
  a: string[][],
  start: Coord,
  end: Coord,
  collisionBlockChar: string,
): Coord[] {
  // Binary obstacle grid: 1 = wall, 0 = free.
  const grid: number[][] = a.map((row) =>
    row.map((cell) => (cell === collisionBlockChar ? 1 : 0)),
  );

  const height = grid.length;
  const width = height > 0 ? grid[0]!.length : 0;

  // Distance map `m`, seeded with 1 at the start.
  const m: number[][] = Array.from({ length: height }, () =>
    new Array<number>(width).fill(0),
  );
  m[start[0]]![start[1]] = 1;

  const makeStep = (k: number): void => {
    for (let i = 0; i < height; i++) {
      for (let j = 0; j < width; j++) {
        if (m[i]![j] !== k) continue;
        if (i > 0 && m[i - 1]![j] === 0 && grid[i - 1]![j] === 0) m[i - 1]![j] = k + 1;
        if (j > 0 && m[i]![j - 1] === 0 && grid[i]![j - 1] === 0) m[i]![j - 1] = k + 1;
        if (i < height - 1 && m[i + 1]![j] === 0 && grid[i + 1]![j] === 0) m[i + 1]![j] = k + 1;
        if (j < width - 1 && m[i]![j + 1] === 0 && grid[i]![j + 1] === 0) m[i]![j + 1] = k + 1;
      }
    }
  };

  let k = 0;
  let exceptHandle = 150;
  while (m[end[0]]![end[1]] === 0) {
    k += 1;
    makeStep(k);
    if (exceptHandle === 0) break;
    exceptHandle -= 1;
  }

  // Backtrace from end to start following decreasing distance.
  let [i, j] = end;
  k = m[i]![j]!;
  const path: Coord[] = [[i, j]];
  while (k > 1) {
    if (i > 0 && m[i - 1]![j] === k - 1) {
      i = i - 1;
      path.push([i, j]);
      k -= 1;
    } else if (j > 0 && m[i]![j - 1] === k - 1) {
      j = j - 1;
      path.push([i, j]);
      k -= 1;
    } else if (i < height - 1 && m[i + 1]![j] === k - 1) {
      i = i + 1;
      path.push([i, j]);
      k -= 1;
    } else if (j < width - 1 && m[i]![j + 1] === k - 1) {
      j = j + 1;
      path.push([i, j]);
      k -= 1;
    } else {
      break; // no further predecessor (matches Python falling out of the ifs)
    }
  }

  path.reverse();
  return path;
}

/**
 * Public path finder. Port of `path_finder`: takes `[x, y]` start/end, swaps to
 * `[row, col]` for the wavefront, then swaps the result back to `[x, y]`.
 */
export function pathFinder(
  maze: string[][],
  start: Coord,
  end: Coord,
  collisionBlockChar: string,
): Coord[] {
  const s: Coord = [start[1], start[0]];
  const e: Coord = [end[1], end[0]];
  const path = pathFinderV2(maze, s, e, collisionBlockChar);
  return path.map(([i, j]): Coord => [j, i]);
}

/**
 * Port of `closest_coordinate`: the target nearest to `curr` by Euclidean
 * distance. Ties resolve to the first candidate, matching the Python `>` check.
 */
export function closestCoordinate(
  curr: Coord,
  targets: Coord[],
): Coord | null {
  let minDist: number | null = null;
  let closest: Coord | null = null;
  for (const c of targets) {
    const dist = Math.abs(Math.hypot(c[0] - curr[0], c[1] - curr[1]));
    if (closest === null) {
      minDist = dist;
      closest = c;
    } else if (minDist !== null && minDist > dist) {
      minDist = dist;
      closest = c;
    }
  }
  return closest;
}
