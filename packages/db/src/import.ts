import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  SimMetaSchema,
  StepEnvironmentSchema,
  type SimMeta,
} from "@ga/schemas";
import type { DbHandle } from "./client.ts";
import { memoryNodes, personas, simulations } from "./schema.ts";

export interface ImportResult {
  simId: string;
  meta: SimMeta;
  personaCount: number;
  memoryNodeCount: number;
}

/**
 * Import a reverie storage folder (`storage/<sim>/`) into the database:
 * simulation row, persona rows (with initial tile from `environment/<step>.json`
 * and full `scratch.json` kept as JSON meta), and any bootstrap memory nodes.
 *
 * Base sims (e.g. `base_the_ville_isabella_maria_klaus`) ship with empty memory
 * streams; saved runs (`July1_...`) carry populated `nodes.json`. Embeddings are
 * intentionally left null here — M2 backfills them with `nomic-embed-text`.
 */
export async function importBaseSim(
  handle: DbHandle,
  storageDir: string,
  opts: { simId?: string; createdAt?: number } = {},
): Promise<ImportResult> {
  const meta = SimMetaSchema.parse(
    JSON.parse(readFileSync(join(storageDir, "reverie", "meta.json"), "utf8")),
  );
  const simId = opts.simId ?? basename(storageDir);
  const createdAt = opts.createdAt ?? 0;

  // Initial positions from the step's environment file.
  const envPath = join(storageDir, "environment", `${meta.step}.json`);
  const env = existsSync(envPath)
    ? StepEnvironmentSchema.parse(JSON.parse(readFileSync(envPath, "utf8")))
    : {};

  const rows = {
    sim: {
      id: simId,
      name: simId,
      mazeName: meta.maze_name,
      startDate: meta.start_date,
      currTime: meta.curr_time,
      secPerStep: meta.sec_per_step,
      step: meta.step,
      forkSimCode: meta.fork_sim_code ?? null,
      createdAt,
    },
    personas: [] as (typeof personas.$inferInsert)[],
    memory: [] as (typeof memoryNodes.$inferInsert)[],
  };

  for (const name of meta.persona_names) {
    const scratchPath = join(
      storageDir,
      "personas",
      name,
      "bootstrap_memory",
      "scratch.json",
    );
    const scratch = existsSync(scratchPath)
      ? JSON.parse(readFileSync(scratchPath, "utf8"))
      : null;
    const envPos = env[name];
    const scratchTile: [number, number] | undefined = scratch?.curr_tile;

    rows.personas.push({
      id: `${simId}:${name}`,
      simId,
      name,
      currTileX: envPos?.x ?? scratchTile?.[0] ?? null,
      currTileY: envPos?.y ?? scratchTile?.[1] ?? null,
      meta: scratch,
    });

    rows.memory.push(...readMemoryNodes(storageDir, simId, name));
  }

  await handle.db.insert(simulations).values(rows.sim);
  if (rows.personas.length) await handle.db.insert(personas).values(rows.personas);
  if (rows.memory.length) await handle.db.insert(memoryNodes).values(rows.memory);

  return {
    simId,
    meta,
    personaCount: rows.personas.length,
    memoryNodeCount: rows.memory.length,
  };
}

/** Read a persona's bootstrap `nodes.json` into memory-node insert rows. */
function readMemoryNodes(
  storageDir: string,
  simId: string,
  name: string,
): (typeof memoryNodes.$inferInsert)[] {
  const nodesPath = join(
    storageDir,
    "personas",
    name,
    "bootstrap_memory",
    "associative_memory",
    "nodes.json",
  );
  if (!existsSync(nodesPath)) return [];
  const nodes = JSON.parse(readFileSync(nodesPath, "utf8")) as Record<
    string,
    Record<string, unknown>
  >;

  const out: (typeof memoryNodes.$inferInsert)[] = [];
  for (const [nodeId, n] of Object.entries(nodes)) {
    out.push({
      id: `${simId}:${name}:${nodeId}`,
      simId,
      personaName: name,
      nodeType: String(n["type"] ?? "event"),
      depth: Number(n["depth"] ?? 0),
      createdStep: null,
      created: (n["created"] as string) ?? null,
      expiration: (n["expiration"] as string) ?? null,
      subject: (n["subject"] as string) ?? null,
      predicate: (n["predicate"] as string) ?? null,
      object: (n["object"] as string) ?? null,
      description: String(n["description"] ?? ""),
      poignancy: Number(n["poignancy"] ?? 0),
      keywords: (n["keywords"] as unknown) ?? null,
      filling: (n["filling"] as unknown) ?? null,
      embedding: null, // backfilled in M2
    });
  }
  return out;
}

function basename(p: string): string {
  const parts = p.replace(/[/\\]+$/, "").split(/[/\\]/);
  return parts[parts.length - 1] ?? p;
}
