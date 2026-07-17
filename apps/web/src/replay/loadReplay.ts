import {
  MasterMovementSchema,
  SimMetaSchema,
  type MasterMovement,
  type SimMeta,
} from "@ga/schemas";

export interface ReplayData {
  simCode: string;
  meta: SimMeta;
  /** Ordered persona names as they first appear at step 0. */
  personaNames: string[];
  /** Initial `[x, y]` tile position per persona at the replay's start step. */
  initPos: Record<string, [number, number]>;
  /** step index (number) -> persona name -> movement. */
  allMovement: MasterMovement;
  /** Numeric step keys, sorted ascending. */
  stepKeys: number[];
}

/**
 * Loads a compressed demo simulation (the reverie `compressed_storage` format)
 * and validates it with the shared Zod schemas. Mirrors the data prep the
 * original Django `demo` view did server-side (translator/views.py), but runs
 * fully client-side for the offline M0 replay.
 */
export async function loadReplay(
  simCode: string,
  startStep = 0,
): Promise<ReplayData> {
  const base = `/replay/${simCode}`;
  const [metaRaw, movementRaw] = await Promise.all([
    fetch(`${base}/meta.json`).then((r) => r.json()),
    fetch(`${base}/master_movement.json`).then((r) => r.json()),
  ]);

  const meta = SimMetaSchema.parse(metaRaw);
  const allMovement = MasterMovementSchema.parse(movementRaw);

  const stepKeys = Object.keys(allMovement)
    .map((k) => Number(k))
    .filter((k) => Number.isFinite(k) && k >= startStep)
    .sort((a, b) => a - b);

  const firstStep = allMovement[String(startStep)] ?? allMovement["0"] ?? {};
  const personaNames = Object.keys(firstStep);

  const initPos: Record<string, [number, number]> = {};
  for (const name of personaNames) {
    const mv = firstStep[name];
    if (mv) initPos[name] = mv.movement;
  }

  return { simCode, meta, personaNames, initPos, allMovement, stepKeys };
}
