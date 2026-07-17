import { z } from "zod";

/**
 * Runtime configuration for the modern backend. Everything is driven by env so
 * the same build runs against different local Ollama models without code
 * changes (see .env.example). No API keys — inference is 100% local.
 */
const ConfigSchema = z.object({
  ollamaBaseUrl: z.string().url().default("http://localhost:11434"),
  model: z.string().default("qwen2.5:14b-instruct"),
  embeddingModel: z.string().default("nomic-embed-text"),
  temperature: z.coerce.number().min(0).max(2).default(0.8),
});

export type Config = z.infer<typeof ConfigSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return ConfigSchema.parse({
    ollamaBaseUrl: env.OLLAMA_BASE_URL,
    model: env.GA_MODEL,
    embeddingModel: env.GA_EMBEDDING_MODEL,
    temperature: env.GA_TEMPERATURE,
  });
}

export const config = loadConfig();
