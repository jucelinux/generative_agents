/**
 * Asset paths for the Smallville ("the_ville") tilemap and character sprites.
 * These are served verbatim from the original tracked game assets via the
 * `public/assets` symlink, so the modern frontend reuses them with zero
 * duplication. Values mirror the load list in the original Django
 * `templates/home/main_script.html` and `templates/demo/main_script.html`.
 */
const V = "/assets/the_ville/visuals";
const MAP_ASSETS = `${V}/map_assets`;

/** Tileset image key -> file path (Phaser preload keys). */
export const TILESET_IMAGES: Record<string, string> = {
  blocks_1: `${MAP_ASSETS}/blocks/blocks_1.png`,
  walls: `${MAP_ASSETS}/v1/Room_Builder_32x32.png`,
  interiors_pt1: `${MAP_ASSETS}/v1/interiors_pt1.png`,
  interiors_pt2: `${MAP_ASSETS}/v1/interiors_pt2.png`,
  interiors_pt3: `${MAP_ASSETS}/v1/interiors_pt3.png`,
  interiors_pt4: `${MAP_ASSETS}/v1/interiors_pt4.png`,
  interiors_pt5: `${MAP_ASSETS}/v1/interiors_pt5.png`,
  CuteRPG_Field_B: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Field_B.png`,
  CuteRPG_Field_C: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Field_C.png`,
  CuteRPG_Harbor_C: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Harbor_C.png`,
  CuteRPG_Village_B: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Village_B.png`,
  CuteRPG_Forest_B: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Forest_B.png`,
  CuteRPG_Desert_C: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Desert_C.png`,
  CuteRPG_Mountains_B: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Mountains_B.png`,
  CuteRPG_Desert_B: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Desert_B.png`,
  CuteRPG_Forest_C: `${MAP_ASSETS}/cute_rpg_word_VXAce/tilesets/CuteRPG_Forest_C.png`,
};

/** Tiled tileset "name" -> Phaser image key, for `map.addTilesetImage`. */
export const TILESET_NAME_TO_KEY: Array<[string, string]> = [
  ["blocks", "blocks_1"],
  ["Room_Builder_32x32", "walls"],
  ["interiors_pt1", "interiors_pt1"],
  ["interiors_pt2", "interiors_pt2"],
  ["interiors_pt3", "interiors_pt3"],
  ["interiors_pt4", "interiors_pt4"],
  ["interiors_pt5", "interiors_pt5"],
  ["CuteRPG_Field_B", "CuteRPG_Field_B"],
  ["CuteRPG_Field_C", "CuteRPG_Field_C"],
  ["CuteRPG_Harbor_C", "CuteRPG_Harbor_C"],
  ["CuteRPG_Village_B", "CuteRPG_Village_B"],
  ["CuteRPG_Forest_B", "CuteRPG_Forest_B"],
  ["CuteRPG_Desert_C", "CuteRPG_Desert_C"],
  ["CuteRPG_Mountains_B", "CuteRPG_Mountains_B"],
  ["CuteRPG_Desert_B", "CuteRPG_Desert_B"],
  ["CuteRPG_Forest_C", "CuteRPG_Forest_C"],
];

/**
 * Tile layers to render, in draw order. Each layer is drawn with every tileset
 * available to it. Names come from the Tiled project (`the_ville_jan7.json`).
 */
export const MAP_LAYERS = [
  "Bottom Ground",
  "Exterior Ground",
  "Exterior Decoration L1",
  "Exterior Decoration L2",
  "Interior Ground",
  "Wall",
  "Interior Furniture L1",
  "Interior Furniture L2 ",
  "Foreground L1",
  "Foreground L2",
] as const;

/** Layers that must render above the personas. */
export const FOREGROUND_LAYERS = new Set(["Foreground L1", "Foreground L2"]);

export const TILEMAP_JSON = `${V}/the_ville_jan7.json`;
export const CHARACTER_ATLAS_JSON = "/assets/characters/atlas.json";
export const SPEECH_BUBBLE = "/assets/speech_bubble/v3.png";

/** Character sprite sheet for a persona, e.g. "Isabella Rodriguez". */
export function characterSheet(personaName: string): string {
  return `/assets/characters/${personaName.replace(/ /g, "_")}.png`;
}

export const TILE_WIDTH = 32;
