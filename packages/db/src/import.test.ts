import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import { createDb, migrate } from "./client.ts";
import { importBaseSim } from "./import.ts";
import { personas, simulations } from "./schema.ts";

const BASE_SIM = fileURLToPath(
  new URL(
    "../../../environment/frontend_server/storage/base_the_ville_isabella_maria_klaus",
    import.meta.url,
  ),
);

test("importBaseSim loads the 3-agent base sim", async () => {
  const handle = createDb();
  await migrate(handle);

  const result = await importBaseSim(handle, BASE_SIM, { simId: "test-sim" });

  assert.equal(result.simId, "test-sim");
  assert.equal(result.personaCount, 3);
  assert.deepEqual(result.meta.persona_names.sort(), [
    "Isabella Rodriguez",
    "Klaus Mueller",
    "Maria Lopez",
  ]);

  const sim = await handle.db
    .select()
    .from(simulations)
    .where(eq(simulations.id, "test-sim"));
  assert.equal(sim.length, 1);
  assert.equal(sim[0]!.mazeName, "the_ville");
  assert.equal(sim[0]!.secPerStep, 10);

  const isabella = await handle.db
    .select()
    .from(personas)
    .where(eq(personas.name, "Isabella Rodriguez"));
  assert.equal(isabella.length, 1);
  // Initial position from environment/0.json.
  assert.equal(isabella[0]!.currTileX, 72);
  assert.equal(isabella[0]!.currTileY, 14);

  handle.client.close();
});
