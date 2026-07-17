import { z } from "zod";

/**
 * Zod schemas mirroring the on-disk simulation storage format used by the
 * original reverie backend (`storage/<sim>/...`). Keeping these faithful lets
 * the modern stack read existing base simulations, saved runs and compressed
 * demos as-is (see MODERNIZATION.md). This package is the single source of
 * truth for those shapes across backend and frontend.
 */

/** A tile coordinate `[x, y]` in maze tile units. */
export const TileCoordSchema = z.tuple([z.number().int(), z.number().int()]);
export type TileCoord = z.infer<typeof TileCoordSchema>;

/**
 * A single line of dialogue as stored in movement files: `[speaker, utterance]`.
 */
export const ChatLineSchema = z.tuple([z.string(), z.string()]);
export type ChatLine = z.infer<typeof ChatLineSchema>;

/**
 * One persona's movement for a single step. Written by the backend to
 * `movement/<step>.json` and, in aggregate, to a compressed
 * `master_movement.json`.
 */
export const PersonaMovementSchema = z.object({
  /** Target tile `[x, y]` the persona moves to this step. */
  movement: TileCoordSchema,
  /** Emoji / short "pronunciatio" shown in the speech balloon. */
  pronunciatio: z.string(),
  /** Human-readable action, e.g. `"sleeping @ the Ville:...:bed"`. */
  description: z.string(),
  /** Conversation lines this step, or null when the persona is not chatting. */
  chat: z.array(ChatLineSchema).nullable(),
});
export type PersonaMovement = z.infer<typeof PersonaMovementSchema>;

/**
 * Live per-step movement file (`movement/<step>.json`): personas keyed by name
 * plus a meta block carrying the in-game clock.
 */
export const StepMovementSchema = z.object({
  persona: z.record(z.string(), PersonaMovementSchema),
  meta: z.object({
    curr_time: z.string(),
  }),
});
export type StepMovement = z.infer<typeof StepMovementSchema>;

/**
 * Compressed demo movement (`master_movement.json`): step index (as a string)
 * to the map of persona movements for that step.
 */
export const MasterMovementSchema = z.record(
  z.string(),
  z.record(z.string(), PersonaMovementSchema),
);
export type MasterMovement = z.infer<typeof MasterMovementSchema>;

/**
 * Simulation metadata (`reverie/meta.json` and compressed `meta.json`).
 */
export const SimMetaSchema = z.object({
  fork_sim_code: z.string().nullable().optional(),
  start_date: z.string(),
  curr_time: z.string().nullable(),
  sec_per_step: z.number().int(),
  maze_name: z.string(),
  persona_names: z.array(z.string()),
  step: z.number().int(),
});
export type SimMeta = z.infer<typeof SimMetaSchema>;

/**
 * One persona's perceived position, as written to `environment/<step>.json`
 * by the frontend and read back by the backend.
 */
export const EnvironmentPersonaSchema = z.object({
  maze: z.string(),
  x: z.number().int(),
  y: z.number().int(),
});
export type EnvironmentPersona = z.infer<typeof EnvironmentPersonaSchema>;

/** Full per-step environment file: persona name to perceived position. */
export const StepEnvironmentSchema = z.record(
  z.string(),
  EnvironmentPersonaSchema,
);
export type StepEnvironment = z.infer<typeof StepEnvironmentSchema>;

/**
 * Maze metadata (`the_ville/matrix/maze_meta_info.json`).
 */
export const MazeMetaSchema = z.object({
  world_name: z.string(),
  maze_width: z.number().int(),
  maze_height: z.number().int(),
  sq_tile_size: z.number().int(),
  special_constraint: z.string().default(""),
});
export type MazeMeta = z.infer<typeof MazeMetaSchema>;
