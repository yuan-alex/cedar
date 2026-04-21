import { persistentAtom, persistentMap } from "@nanostores/persistent";

type ModelValueMap = Record<string, string> & { id: string; name: string };

export const $model = persistentMap<ModelValueMap>("model", {
  id: "cedar/smart",
  name: "Smart",
});
export const $prompt = persistentAtom<string>("prompt");

// MCP tools selection state
export const $mcpSelectedServers = persistentAtom<string>(
  "mcpSelectedServers",
  "",
);

// Web search toggle state
export const $webSearchEnabled = persistentAtom<string>(
  "webSearchEnabled",
  "false",
);

// Reasoning effort state ("off" disables reasoning; otherwise maps to OpenRouter effort)
export type ReasoningEffort = "off" | "minimal" | "low" | "medium" | "high";
export const $reasoningEffort = persistentAtom<ReasoningEffort>(
  "reasoningEffort",
  "medium",
);

if (process.env.NODE_ENV === "development") {
  try {
    // Dynamic import for dev dependency to avoid build errors in production
    const { logger } = require("@nanostores/logger");
    logger({
      Model: $model,
      MCPServers: $mcpSelectedServers,
      WebSearchEnabled: $webSearchEnabled,
      ReasoningEffort: $reasoningEffort,
    });
  } catch (error) {
    // Logger not available in production, skip silently
  }
}
