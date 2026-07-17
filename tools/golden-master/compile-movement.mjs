#!/usr/bin/env node
// Compile a saved reverie run's per-step movement files into a single
// `master_movement.json` (+ meta.json) for frontend replay. Mirrors the
// movement half of reverie/compress_sim_storage.py. No dependencies.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const fe = join(repoRoot, "environment", "frontend_server");

const simCode = process.argv[2];
if (!simCode) {
  console.error("usage: node compile-movement.mjs <sim_code>");
  process.exit(1);
}

const simDir = join(fe, "storage", simCode);
const moveDir = join(simDir, "movement");
if (!existsSync(moveDir)) {
  console.error(`no movement dir at ${moveDir}`);
  process.exit(1);
}

const master = {};
for (const file of readdirSync(moveDir)) {
  const m = /^(\d+)\.json$/.exec(file);
  if (!m) continue;
  const step = m[1];
  const raw = JSON.parse(readFileSync(join(moveDir, file), "utf8"));
  // storage movement files nest personas under "persona"; flatten to name->move.
  master[step] = raw.persona ?? raw;
}

const outDir = join(fe, "compressed_storage", simCode);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "master_movement.json"), JSON.stringify(master));

const metaSrc = join(simDir, "reverie", "meta.json");
if (existsSync(metaSrc)) {
  writeFileSync(join(outDir, "meta.json"), readFileSync(metaSrc));
}

console.log(
  `wrote ${Object.keys(master).length} steps -> compressed_storage/${simCode}/master_movement.json`,
);
