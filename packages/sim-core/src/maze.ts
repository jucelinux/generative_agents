import type { MazeMeta } from "@ga/schemas";
import type { Coord } from "./pathfinding.ts";

/** Details stored per tile, mirroring `Maze.tiles[y][x]` in maze.py. */
export interface TileDetails {
  world: string;
  sector: string;
  arena: string;
  game_object: string;
  spawning_location: string;
  collision: boolean;
  /** Event tuples `[subject, predicate, object, description]`. */
  events: Set<string>;
}

export type AddressLevel = "world" | "sector" | "arena" | "game_object";

/** Default collision color id used in `the_ville` (utils `collision_block_id`). */
export const COLLISION_BLOCK_ID = "32125";

export interface MazeInput {
  meta: MazeMeta;
  /** Reshaped `[height][width]` grids of color ids / "0". */
  collision: string[][];
  sector: string[][];
  arena: string[][];
  gameObject: string[][];
  spawning: string[][];
  /** World label (single value). */
  world: string;
  /** color-id -> label maps from special_blocks/*.csv. */
  sectorBlocks: Map<string, string>;
  arenaBlocks: Map<string, string>;
  gameObjectBlocks: Map<string, string>;
  spawningBlocks: Map<string, string>;
  collisionBlockId?: string;
}

/**
 * TypeScript port of `maze.py`'s `Maze`. Deterministic, no I/O — construct it
 * from already-parsed grids (see loadMaze.ts for the Node file loader, or fetch
 * in the browser). The `collisionMaze` field feeds the path finder directly.
 */
export class Maze {
  readonly mazeWidth: number;
  readonly mazeHeight: number;
  readonly sqTileSize: number;
  readonly specialConstraint: string;
  readonly collisionBlockId: string;
  readonly collisionMaze: string[][];
  readonly tiles: TileDetails[][];
  /** address string -> list of `[x, y]` tiles (order = row-major insertion). */
  readonly addressTiles: Map<string, Coord[]>;

  constructor(input: MazeInput) {
    this.mazeWidth = input.meta.maze_width;
    this.mazeHeight = input.meta.maze_height;
    this.sqTileSize = input.meta.sq_tile_size;
    this.specialConstraint = input.meta.special_constraint;
    this.collisionBlockId = input.collisionBlockId ?? COLLISION_BLOCK_ID;
    this.collisionMaze = input.collision;

    this.tiles = [];
    for (let i = 0; i < this.mazeHeight; i++) {
      const row: TileDetails[] = [];
      for (let j = 0; j < this.mazeWidth; j++) {
        const sector = input.sectorBlocks.get(input.sector[i]![j]!) ?? "";
        const arena = input.arenaBlocks.get(input.arena[i]![j]!) ?? "";
        const gameObject =
          input.gameObjectBlocks.get(input.gameObject[i]![j]!) ?? "";
        const spawning =
          input.spawningBlocks.get(input.spawning[i]![j]!) ?? "";
        const events = new Set<string>();
        const tile: TileDetails = {
          world: input.world,
          sector,
          arena,
          game_object: gameObject,
          spawning_location: spawning,
          collision: input.collision[i]![j] !== "0",
          events,
        };
        // Default game-object event, e.g. "the Ville:...:bed".
        if (gameObject) {
          const objectName = [input.world, sector, arena, gameObject].join(":");
          events.add(objectName);
        }
        row.push(tile);
      }
      this.tiles.push(row);
    }

    // Reverse index: address string -> tile coords (port of address_tiles).
    this.addressTiles = new Map();
    const seen = new Map<string, Set<string>>();
    const push = (addr: string, x: number, y: number) => {
      let set = seen.get(addr);
      if (!set) {
        set = new Set();
        seen.set(addr, set);
        this.addressTiles.set(addr, []);
      }
      const key = `${x},${y}`;
      if (!set.has(key)) {
        set.add(key);
        this.addressTiles.get(addr)!.push([x, y]);
      }
    };
    for (let i = 0; i < this.mazeHeight; i++) {
      for (let j = 0; j < this.mazeWidth; j++) {
        const t = this.tiles[i]![j]!;
        if (t.sector) push(`${t.world}:${t.sector}`, j, i);
        if (t.arena) push(`${t.world}:${t.sector}:${t.arena}`, j, i);
        if (t.game_object)
          push(`${t.world}:${t.sector}:${t.arena}:${t.game_object}`, j, i);
        if (t.spawning_location)
          push(`<spawn_loc>${t.spawning_location}`, j, i);
      }
    }
  }

  /** Pixel coordinate `[px, py]` -> tile coordinate `[x, y]`. */
  turnCoordinateToTile(px: Coord): Coord {
    return [
      Math.ceil(px[0] / this.sqTileSize),
      Math.ceil(px[1] / this.sqTileSize),
    ];
  }

  /** Tile details at `[x, y]` (i.e. `tiles[y][x]`). */
  accessTile(tile: Coord): TileDetails {
    return this.tiles[tile[1]]![tile[0]]!;
  }

  /** Colon-joined address for a tile up to the requested level. */
  getTilePath(tile: Coord, level: AddressLevel): string {
    const t = this.accessTile(tile);
    let path = `${t.world}`;
    if (level === "world") return path;
    path += `:${t.sector}`;
    if (level === "sector") return path;
    path += `:${t.arena}`;
    if (level === "arena") return path;
    path += `:${t.game_object}`;
    return path;
  }

  /** True if the tile at `[x, y]` is a collision block. */
  collision(tile: Coord): boolean {
    return this.accessTile(tile).collision;
  }

  /**
   * Tiles within a square radius of `tile`. Port of `get_nearby_tiles` —
   * including its `< right/bottom` exclusive bounds and `(i, j)` = `(x, y)`
   * emission order.
   */
  getNearbyTiles(tile: Coord, visionR: number): Coord[] {
    let leftEnd = 0;
    if (tile[0] - visionR > leftEnd) leftEnd = tile[0] - visionR;

    let rightEnd = this.mazeWidth - 1;
    if (tile[0] + visionR + 1 < rightEnd) rightEnd = tile[0] + visionR + 1;

    let bottomEnd = this.mazeHeight - 1;
    if (tile[1] + visionR + 1 < bottomEnd) bottomEnd = tile[1] + visionR + 1;

    let topEnd = 0;
    if (tile[1] - visionR > topEnd) topEnd = tile[1] - visionR;

    const nearby: Coord[] = [];
    for (let i = leftEnd; i < rightEnd; i++) {
      for (let j = topEnd; j < bottomEnd; j++) {
        nearby.push([i, j]);
      }
    }
    return nearby;
  }
}
