import { config } from "./config.ts";
import { agentNames } from "./mastra.ts";

/**
 * M0 entrypoint: prints the resolved local configuration and the registered
 * agents. Useful as a smoke check ("is my Ollama config sane?") before the
 * simulation server (M4) exists. Run with `pnpm --filter @ga/backend smoke`.
 */
function main() {
  console.log("Generative Agents — modern backend (M0 skeleton)");
  console.log("  Ollama base URL :", config.ollamaBaseUrl);
  console.log("  Reasoning model :", config.model);
  console.log("  Embedding model :", config.embeddingModel);
  console.log("  Temperature     :", config.temperature);
  console.log("  Mastra agents   :", agentNames.join(", "));
}

main();
