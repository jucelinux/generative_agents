import { Mastra } from "@mastra/core/mastra";
import { Agent } from "@mastra/core/agent";
import { config } from "./config.ts";
import { reasoningModel } from "./llm.ts";

/**
 * M0 placeholder agent. It proves the Ollama-backed Mastra wiring end to end
 * before the real persona cognitive modules (perceive → retrieve → plan →
 * reflect → execute → converse) are ported in M3. Each of those will become a
 * dedicated agent/tool inside a Mastra workflow.
 */
const narrator = new Agent({
  id: "smallville-narrator",
  name: "smallville-narrator",
  instructions:
    "You narrate the daily life of agents in the town of Smallville. " +
    "Given a persona name and a short action, describe it in one vivid sentence.",
  model: reasoningModel,
});

export const agents = { narrator };
export const agentNames = Object.keys(agents);

export const mastra = new Mastra({ agents });

export { config };
