import { test } from "node:test";
import assert from "node:assert/strict";
import { pathFinder, closestCoordinate, type Coord } from "./pathfinding.ts";

// The toy maze from path_finder.py's __main__. "#" = wall, " " = free.
const MAZE = [
  ["#", "#", "#", "#", "#", "#", "#", "#", "#", "#", "#", "#", "#"],
  [" ", " ", "#", " ", " ", " ", " ", " ", "#", " ", " ", " ", "#"],
  ["#", " ", "#", " ", " ", "#", "#", " ", " ", " ", "#", " ", "#"],
  ["#", " ", "#", " ", " ", "#", "#", " ", "#", " ", "#", " ", "#"],
  ["#", " ", " ", " ", " ", " ", " ", " ", "#", " ", " ", " ", "#"],
  ["#", "#", "#", " ", "#", " ", "#", "#", "#", " ", "#", " ", "#"],
  ["#", " ", " ", " ", " ", " ", " ", " ", " ", " ", "#", " ", " "],
  ["#", "#", "#", "#", "#", "#", "#", "#", "#", "#", "#", "#", "#"],
];

// Golden outputs captured from the original Python path_finder.py.
test("pathFinder matches Python — case 1", () => {
  const got = pathFinder(MAZE, [1, 1], [11, 6], "#");
  const expected: Coord[] = [
    [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4],
    [7, 4], [7, 3], [7, 2], [8, 2], [9, 2], [9, 3], [9, 4], [10, 4], [11, 4],
    [11, 5], [11, 6],
  ];
  assert.deepEqual(got, expected);
});

test("pathFinder matches Python — case 2", () => {
  const got = pathFinder(MAZE, [3, 1], [9, 4], "#");
  const expected: Coord[] = [
    [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [7, 2], [8, 2], [9, 2], [9, 3],
    [9, 4],
  ];
  assert.deepEqual(got, expected);
});

test("pathFinder matches Python — trivial (start == end)", () => {
  assert.deepEqual(pathFinder(MAZE, [1, 1], [1, 1], "#"), [[1, 1]]);
});

test("closestCoordinate matches Python", () => {
  assert.deepEqual(
    closestCoordinate([0, 0], [
      [5, 5],
      [2, 1],
      [2, 2],
    ]),
    [2, 1],
  );
});
