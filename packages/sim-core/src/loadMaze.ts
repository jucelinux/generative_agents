import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MazeMetaSchema } from "@ga/schemas";
import { parseMazeRow, reshape } from "./csv.ts";
import { parseBlocks, parseWorldBlock } from "./blocks.ts";
import { Maze, type MazeInput } from "./maze.ts";

/**
 * Node loader: build a {@link Maze} from a `the_ville/matrix` directory on disk
 * (the reverie asset layout). Kept in its own module so the core stays
 * isomorphic — the browser builds the same {@link MazeInput} via fetch instead.
 */
export function loadMaze(matrixDir: string): Maze {
  const read = (p: string) => readFileSync(join(matrixDir, p), "utf8");

  const meta = MazeMetaSchema.parse(JSON.parse(read("maze_meta_info.json")));
  const width = meta.maze_width;

  const grid = (rel: string) => reshape(parseMazeRow(read(rel)), width);

  const input: MazeInput = {
    meta,
    collision: grid("maze/collision_maze.csv"),
    sector: grid("maze/sector_maze.csv"),
    arena: grid("maze/arena_maze.csv"),
    gameObject: grid("maze/game_object_maze.csv"),
    spawning: grid("maze/spawning_location_maze.csv"),
    world: parseWorldBlock(read("special_blocks/world_blocks.csv")),
    sectorBlocks: parseBlocks(read("special_blocks/sector_blocks.csv")),
    arenaBlocks: parseBlocks(read("special_blocks/arena_blocks.csv")),
    gameObjectBlocks: parseBlocks(read("special_blocks/game_object_blocks.csv")),
    spawningBlocks: parseBlocks(
      read("special_blocks/spawning_location_blocks.csv"),
    ),
  };

  return new Maze(input);
}
