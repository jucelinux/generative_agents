import { parseCsvRows } from "./csv.ts";

/**
 * Parse a special-blocks CSV (`sector_blocks.csv`, etc.) into a color-id ->
 * label map. Mirrors `sb_dict[i[0]] = i[-1]` in maze.py: first column is the
 * Tiled color id, last column is the human label.
 */
export function parseBlocks(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of parseCsvRows(text)) {
    if (row.length === 0) continue;
    const id = row[0]!;
    const label = row[row.length - 1]!;
    map.set(id, label);
  }
  return map;
}

/** Parse `world_blocks.csv`: the world label is the last column of row 0. */
export function parseWorldBlock(text: string): string {
  const rows = parseCsvRows(text);
  const first = rows[0];
  if (!first || first.length === 0) return "";
  return first[first.length - 1]!;
}
