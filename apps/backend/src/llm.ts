import { createOllama } from "ai-sdk-ollama";
import { config } from "./config.ts";

/**
 * Local Ollama provider (no API keys, runs on the user's GPU). Built on the
 * official Ollama client via the ai-sdk-ollama provider so it plugs straight
 * into the Vercel AI SDK / Mastra model interface.
 *
 * This is the single place model selection happens; the cognitive loop (M3)
 * consumes `reasoningModel` for every prompt and `embeddingModel` for the
 * memory stream — replacing the original `gpt_structure.py` OpenAI calls.
 */
export const ollama = createOllama({ baseURL: config.ollamaBaseUrl });

/** Reasoning model used by persona cognition (perceive/plan/reflect/...). */
export const reasoningModel = ollama(config.model);

/** Embedding model for associative-memory retrieval (was ada-002). */
export const embeddingModel = ollama.textEmbeddingModel(config.embeddingModel);
