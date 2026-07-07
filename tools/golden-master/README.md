# Golden-master (fidelity oracle)

The original Python `reverie` backend is kept **only** as a reference oracle for
validating the TypeScript port — it never serves traffic and is not part of the
modern runtime (see `../../MODERNIZATION.md`). Once the cognitive loop reaches
parity (M3/M4) the Python engine is moved to `legacy/`.

## Capture a reference run

The original engine still runs as documented in the root `README.md`:

1. Create `reverie/backend_server/utils.py` (OpenAI key etc.).
2. Start the Django env server and `python reverie.py`.
3. `run <N>` for N steps, then `fin` to save.

The saved run under `environment/frontend_server/storage/<sim>/` is the
reference snapshot. Its `movement/<step>.json` and `environment/<step>.json`
files are what the TS engine must reproduce.

## Compile per-step movement into a replay file

Saved runs store one file per step (`movement/<step>.json`). To turn a run into
a single `master_movement.json` (the shape the frontend replay consumes), use:

```bash
node tools/golden-master/compile-movement.mjs <sim_code>
```

This mirrors `reverie/compress_sim_storage.py` but emits only the movement map,
writing `compressed_storage/<sim_code>/master_movement.json` next to a copied
`meta.json`. The repo already ships one compiled demo
(`July1_the_ville_isabella_maria_klaus-step-3-20`) used as the default frontend
fixture.

## Diffing (M1+)

Fidelity checks compare the TS engine's emitted `movement/<step>.json` against
the reference snapshot: exact tile positions and action addresses are compared
structurally; plans and conversations are reviewed qualitatively (LLM output is
not bit-reproducible, especially across model families).
