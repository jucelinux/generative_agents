import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { loadMaze } from "./loadMaze.ts";
import { pathFinder, type Coord } from "./pathfinding.ts";

const MATRIX_DIR = fileURLToPath(
  new URL(
    "../../../environment/frontend_server/static_dirs/assets/the_ville/matrix",
    import.meta.url,
  ),
);

const maze = loadMaze(MATRIX_DIR);

test("loads the_ville dimensions", () => {
  assert.equal(maze.mazeWidth, 140);
  assert.equal(maze.mazeHeight, 100);
  assert.equal(maze.sqTileSize, 32);
});

test("collision flags match the raw maze", () => {
  // (80, 12) is the first collision tile in the_ville; (73, 14) is free.
  assert.equal(maze.collision([80, 12]), true);
  assert.equal(maze.collision([73, 14]), false);
});

test("getTilePath resolves Isabella's bed address", () => {
  assert.equal(
    maze.getTilePath([73, 14], "game_object"),
    "the Ville:Isabella Rodriguez's apartment:main room:bed",
  );
  assert.equal(maze.getTilePath([73, 14], "world"), "the Ville");
});

test("addressTiles indexes the bed arena", () => {
  const tiles = maze.addressTiles.get(
    "the Ville:Isabella Rodriguez's apartment:main room:bed",
  );
  assert.ok(tiles && tiles.length > 0);
  assert.ok(tiles.some(([x, y]) => x === 73 && y === 14));
});

test("pathFinder over the real collision maze matches Python", () => {
  const got = pathFinder(maze.collisionMaze, [73, 14], [76, 16], maze.collisionBlockId);
  const expected: Coord[] = [
    [73, 14], [74, 14], [75, 14], [76, 14], [76, 15], [76, 16],
  ];
  assert.deepEqual(got, expected);
});
