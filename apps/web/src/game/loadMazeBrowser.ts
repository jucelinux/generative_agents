import {
  Maze,
  parseBlocks,
  parseMazeRow,
  parseWorldBlock,
  reshape,
  type MazeInput,
} from "@ga/sim-core";
import { MazeMetaSchema } from "@ga/schemas";

/**
 * Browser counterpart to sim-core's Node `loadMaze`: fetch the `the_ville/matrix`
 * assets (served via the public/assets symlink) and build the same {@link Maze}.
 * Proves the deterministic world logic runs unchanged in the frontend.
 */
export async function loadMazeBrowser(
  matrixBase = "/assets/the_ville/matrix",
): Promise<Maze> {
  const text = (p: string) => fetch(`${matrixBase}/${p}`).then((r) => r.text());

  const meta = MazeMetaSchema.parse(
    JSON.parse(await text("maze_meta_info.json")),
  );
  const width = meta.maze_width;
  const grid = async (rel: string) => reshape(parseMazeRow(await text(rel)), width);

  const input: MazeInput = {
    meta,
    collision: await grid("maze/collision_maze.csv"),
    sector: await grid("maze/sector_maze.csv"),
    arena: await grid("maze/arena_maze.csv"),
    gameObject: await grid("maze/game_object_maze.csv"),
    spawning: await grid("maze/spawning_location_maze.csv"),
    world: parseWorldBlock(await text("special_blocks/world_blocks.csv")),
    sectorBlocks: parseBlocks(await text("special_blocks/sector_blocks.csv")),
    arenaBlocks: parseBlocks(await text("special_blocks/arena_blocks.csv")),
    gameObjectBlocks: parseBlocks(
      await text("special_blocks/game_object_blocks.csv"),
    ),
    spawningBlocks: parseBlocks(
      await text("special_blocks/spawning_location_blocks.csv"),
    ),
  };

  return new Maze(input);
}
