# Modernization: Generative Agents → Mastra + React/Vite/Phaser (local Ollama)

This fork modernizes the reference implementation of *"Generative Agents:
Interactive Simulacra of Human Behavior"* (Park et al., 2023). The original is a
Python `reverie` simulation engine talking to a Django + Phaser frontend over
JSON files. We are porting it to a TypeScript stack:

- **Backend** — [Mastra](https://mastra.ai) (agents, workflows, memory, tools),
  running **100% locally on [Ollama](https://ollama.com)** (no API keys).
- **Frontend** — **React + Vite** embedding the original **Phaser** world and
  reusing every game asset verbatim.

The goal is a **faithful but modernized** port (structured output, context
engineering, current-consensus prompts) that becomes an **extensible platform**,
not a 1:1 copy. Behavioral fidelity to the paper is the baseline; the Python
engine is kept transiently as a golden-master oracle (`tools/golden-master/`)
and retired to `legacy/` once parity is reached. Nothing Python ships in the
final runtime.

## Repository layout (new)

```
apps/
  backend/   # @ga/backend — Mastra app + Ollama provider (M0 skeleton)
  web/       # @ga/web — Vite + React + Phaser replay/live viewer
packages/
  schemas/   # @ga/schemas — Zod schemas for the on-disk storage format (shared)
tools/
  golden-master/  # run the Python original, compile snapshots, diff fidelity
```

The original Python/Django trees (`reverie/`, `environment/`) are untouched:
their game assets and saved simulations are reused as-is by the new frontend
(via symlinks in `apps/web/public/`) and as fidelity fixtures.

## Milestones

- **M0 — skeleton + visual pipeline (no LLM).** ← current
  Monorepo, Mastra+Ollama skeleton, and a Vite/React/Phaser viewer that
  **replays a saved simulation** (`the_ville`) from the existing compressed
  storage, proving assets + rendering + schemas end to end.
- **M1** — port the deterministic world (maze, pathfinding, persona movement).
- **M2** — port the memory system (associative/scratch/spatial) + local embeddings.
- **M3** — port the cognitive loop as a Mastra workflow, modernizing prompts.
- **M4** — live simulation server (WS/HTTP) + live frontend + save/replay parity.
- **M5** — evolved platform: config-driven agents/maps/models, observability.

## Getting started

Prerequisites: Node ≥ 20, pnpm, and (for the backend) a running Ollama.

```bash
pnpm install

# Frontend replay (M0 deliverable) — opens the Smallville viewer:
pnpm dev:web

# Backend config smoke check:
cp apps/backend/.env.example apps/backend/.env   # then edit for your GPU
pnpm --filter @ga/backend smoke

# Typecheck everything:
pnpm typecheck
```

### Local model (RTX 3060)

Ollama models are selected via env (`apps/backend/.env`). Suggested starting
points, to validate by latency/fidelity on your card:

- RTX 3060 **12GB**: `qwen2.5:14b-instruct` (Q4) primary, `llama3.1:8b` fallback.
- RTX 3060 **8GB**: `llama3.1:8b` or `qwen2.5:7b-instruct` (Q4).
- Embeddings: `nomic-embed-text` (768-dim), replacing `text-embedding-ada-002`.

```bash
ollama pull qwen2.5:14b-instruct
ollama pull nomic-embed-text
```
