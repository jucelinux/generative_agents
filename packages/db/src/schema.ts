import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

/**
 * Drizzle schema for the modern engine's persistent state. Replaces the
 * original file-per-step JSON storage (`storage/<sim>/...`) with a database —
 * SQLite/libsql in dev, Postgres+pgvector in prod. Tables derive from the
 * reverie structures: `reverie/meta.json`, movement files, and the
 * `ConceptNode` fields of `associative_memory.py`.
 */

export const simulations = sqliteTable("simulations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  mazeName: text("maze_name").notNull(),
  startDate: text("start_date").notNull(),
  currTime: text("curr_time"),
  secPerStep: integer("sec_per_step").notNull(),
  step: integer("step").notNull().default(0),
  forkSimCode: text("fork_sim_code"),
  createdAt: integer("created_at").notNull(),
});

export const personas = sqliteTable(
  "personas",
  {
    id: text("id").primaryKey(),
    simId: text("sim_id")
      .notNull()
      .references(() => simulations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    currTileX: integer("curr_tile_x"),
    currTileY: integer("curr_tile_y"),
    /** Serialized scratch / bootstrap metadata (JSON). */
    meta: text("meta", { mode: "json" }),
  },
  (t) => [index("personas_sim_idx").on(t.simId)],
);

/** One persona's movement at one step (mirrors `movement/<step>.json`). */
export const steps = sqliteTable(
  "steps",
  {
    simId: text("sim_id")
      .notNull()
      .references(() => simulations.id, { onDelete: "cascade" }),
    step: integer("step").notNull(),
    personaName: text("persona_name").notNull(),
    movementX: integer("movement_x").notNull(),
    movementY: integer("movement_y").notNull(),
    pronunciatio: text("pronunciatio"),
    description: text("description"),
    chat: text("chat", { mode: "json" }),
    currTime: text("curr_time"),
  },
  (t) => [
    primaryKey({ columns: [t.simId, t.step, t.personaName] }),
    index("steps_sim_step_idx").on(t.simId, t.step),
  ],
);

/**
 * The memory stream (associative memory). One row per `ConceptNode`. The
 * `embedding` column is sized for `nomic-embed-text` (768-dim); M2 turns it
 * into a real vector index (libsql vector / pgvector). For now it holds the
 * JSON array so retrieval can be wired incrementally.
 */
export const memoryNodes = sqliteTable(
  "memory_nodes",
  {
    id: text("id").primaryKey(),
    simId: text("sim_id")
      .notNull()
      .references(() => simulations.id, { onDelete: "cascade" }),
    personaName: text("persona_name").notNull(),
    /** "event" | "thought" | "chat". */
    nodeType: text("node_type").notNull(),
    depth: integer("depth").notNull().default(0),
    createdStep: integer("created_step"),
    created: text("created"),
    expiration: text("expiration"),
    subject: text("subject"),
    predicate: text("predicate"),
    object: text("object"),
    description: text("description").notNull(),
    poignancy: integer("poignancy").notNull().default(0),
    keywords: text("keywords", { mode: "json" }),
    filling: text("filling", { mode: "json" }),
    /** 768-dim embedding as JSON until the vector index lands in M2. */
    embedding: text("embedding", { mode: "json" }),
  },
  (t) => [
    index("memory_sim_persona_idx").on(t.simId, t.personaName),
    index("memory_type_idx").on(t.nodeType),
  ],
);

export const EMBEDDING_DIM = 768;

/** Raw DDL used by {@link migrate} (kept in sync with the tables above). */
export const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    maze_name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    curr_time TEXT,
    sec_per_step INTEGER NOT NULL,
    step INTEGER NOT NULL DEFAULT 0,
    fork_sim_code TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS personas (
    id TEXT PRIMARY KEY,
    sim_id TEXT NOT NULL REFERENCES simulations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    curr_tile_x INTEGER,
    curr_tile_y INTEGER,
    meta TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS personas_sim_idx ON personas (sim_id)`,
  `CREATE TABLE IF NOT EXISTS steps (
    sim_id TEXT NOT NULL REFERENCES simulations(id) ON DELETE CASCADE,
    step INTEGER NOT NULL,
    persona_name TEXT NOT NULL,
    movement_x INTEGER NOT NULL,
    movement_y INTEGER NOT NULL,
    pronunciatio TEXT,
    description TEXT,
    chat TEXT,
    curr_time TEXT,
    PRIMARY KEY (sim_id, step, persona_name)
  )`,
  `CREATE INDEX IF NOT EXISTS steps_sim_step_idx ON steps (sim_id, step)`,
  `CREATE TABLE IF NOT EXISTS memory_nodes (
    id TEXT PRIMARY KEY,
    sim_id TEXT NOT NULL REFERENCES simulations(id) ON DELETE CASCADE,
    persona_name TEXT NOT NULL,
    node_type TEXT NOT NULL,
    depth INTEGER NOT NULL DEFAULT 0,
    created_step INTEGER,
    created TEXT,
    expiration TEXT,
    subject TEXT,
    predicate TEXT,
    object TEXT,
    description TEXT NOT NULL,
    poignancy INTEGER NOT NULL DEFAULT 0,
    keywords TEXT,
    filling TEXT,
    embedding TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS memory_sim_persona_idx ON memory_nodes (sim_id, persona_name)`,
  `CREATE INDEX IF NOT EXISTS memory_type_idx ON memory_nodes (node_type)`,
];
