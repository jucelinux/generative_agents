import { pathFinder, type Coord, type Maze } from "@ga/sim-core";
import type { MasterMovement, SimMeta } from "@ga/schemas";
import type { ReplayData } from "./loadReplay.ts";

export interface PathPersona {
  name: string;
  start: Coord;
}

/** Candidate destination offsets (tiles), tried in order until one is reachable. */
const CANDIDATE_OFFSETS: Coord[] = [
  [0, 18], [18, 0], [0, -18], [-18, 0],
  [12, 12], [-12, 12], [12, -12], [-12, -12],
  [0, 8], [8, 0],
];

/**
 * Synthesize a {@link ReplayData} whose movement comes from the **TypeScript
 * path finder** (sim-core), not from a saved simulation. For each persona we
 * pick the first reachable nearby free tile and route to it with `pathFinder`,
 * then emit one movement per path tile. Feeding this to the existing
 * ReplayScene proves the ported deterministic world drives the Phaser sprites.
 */
export function buildPathReplay(maze: Maze, people: PathPersona[]): ReplayData {
  const personaNames = people.map((p) => p.name);
  const initPos: Record<string, [number, number]> = {};
  const paths: Record<string, Coord[]> = {};

  for (const p of people) {
    initPos[p.name] = p.start;
    paths[p.name] = routeToNearbyTarget(maze, p.start);
  }

  const maxLen = Math.max(1, ...Object.values(paths).map((p) => p.length));
  const allMovement: MasterMovement = {};

  for (let step = 0; step < maxLen; step++) {
    const frame: MasterMovement[string] = {};
    for (const name of personaNames) {
      const path = paths[name]!;
      const idx = Math.min(step, path.length - 1);
      const tile = path[idx]!;
      const prev = step > 0 ? path[Math.min(step - 1, path.length - 1)] : undefined;
      // Delta-encode: only emit when the tile changes (or on step 0).
      if (step === 0 || !prev || prev[0] !== tile[0] || prev[1] !== tile[1]) {
        const arrived = idx >= path.length - 1;
        frame[name] = {
          movement: tile,
          pronunciatio: arrived ? "🧍" : "🚶",
          description: `${arrived ? "arrived" : "walking"} @ the Ville`,
          chat: null,
        };
      }
    }
    allMovement[String(step)] = frame;
  }

  const meta: SimMeta = {
    fork_sim_code: null,
    start_date: "February 13, 2023",
    curr_time: null,
    sec_per_step: 10,
    maze_name: "the_ville",
    persona_names: personaNames,
    step: 0,
  };

  return {
    simCode: "pathfinding-demo (sim-core)",
    meta,
    personaNames,
    initPos,
    allMovement,
    stepKeys: Array.from({ length: maxLen }, (_, i) => i),
  };
}

/** Try candidate targets around `start`; return the first reachable route. */
function routeToNearbyTarget(maze: Maze, start: Coord): Coord[] {
  for (const [dx, dy] of CANDIDATE_OFFSETS) {
    const target: Coord = [start[0] + dx, start[1] + dy];
    if (
      target[0] < 0 ||
      target[1] < 0 ||
      target[0] >= maze.mazeWidth ||
      target[1] >= maze.mazeHeight
    )
      continue;
    if (maze.collision(target)) continue;

    const path = pathFinder(
      maze.collisionMaze,
      start,
      target,
      maze.collisionBlockId,
    );
    const last = path[path.length - 1];
    if (path.length > 1 && last && last[0] === target[0] && last[1] === target[1]) {
      return path;
    }
  }
  return [start];
}
