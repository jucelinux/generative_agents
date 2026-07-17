/**
 * CSV helpers matching the original `global_methods.read_file_to_list` behavior:
 * every cell is trimmed (`i.strip()`), which is what makes the collision maze
 * values compare as "0"/"32125" rather than " 0"/" 32125".
 */

/**
 * Parse a single-row maze CSV (the matrix files are one logical row of
 * width*height cells) into a flat, trimmed string array.
 */
export function parseMazeRow(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split(",")
    .map((cell) => cell.trim())
    .filter((cell, idx, arr) => !(cell === "" && idx === arr.length - 1));
}

/** Reshape a flat row of `width*height` cells into a `[height][width]` grid. */
export function reshape(cells: string[], width: number): string[][] {
  const grid: string[][] = [];
  for (let i = 0; i < cells.length; i += width) {
    grid.push(cells.slice(i, i + width));
  }
  return grid;
}

/** Parse a full CSV (multi-row) into trimmed rows. */
export function parseCsvRows(text: string): string[][] {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => line.split(",").map((c) => c.trim()));
}
