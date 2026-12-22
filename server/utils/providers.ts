import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createProviderRegistry } from "ai";

import { config, getEnabledModelMappings } from "@/server/utils/config";

import rawModelsData from "./models.json";

export const registry = createProviderRegistry({
  "opencode-go": createOpenAICompatible({
    name: "opencode-go",
    apiKey: process.env.OPENCODE_API_KEY,
    baseURL: "https://opencode.ai/inference/go/openai/v1",
  }),
  openrouter: createOpenAICompatible({
    name: "openrouter",
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
  }),
});

export interface IProvider {
  id: string;
  env: string[];
  npm: string;
  api: string;
  name: string;
  doc: string;
  models: Record<string, IModel>;
}

export interface IModel {
  id: string;
  name: string;
  attachment: boolean;
  reasoning: boolean;
  temperature: boolean;
  tool_call: boolean;
  knowledge: string;
  release_date: string;
  last_updated: string;
  modalities: {
    input: string[];
    output: string[];
  };
  open_weights: boolean;
  cost: {
    input: number;
    output: number;
    cache_read: number;
    cache_write: number;
  };
  limit: {
    context: number;
    output: number;
  };
}

export interface ICedarModel {
  id: string;
  name: string;
  provider?: string;
  icon?: string;
  description?: string;
  reasoning?: boolean;
  fast?: boolean;
  experimental?: boolean;
}

export interface ICedarProvider {
  id: string;
  env: string[];
  name: string;
  models: Record<string, ICedarModel>;
}

export interface ModelRoute {
  id: string;
  provider: string;
  variant?: string;
}

export interface ModelChoice extends ICedarModel {
  routes: ModelRoute[];
}

export function getModels(
  env: Record<string, string | undefined> = process.env,
): ModelChoice[] {
  const models: ModelChoice[] = [];
  const providers = Object.values(rawModelsData).filter(
    (provider) =>
      config.providers[provider.id]?.enabled !== false &&
      provider.env.every((key) => env[key]),
  );

  // Legacy mappings use the provider-qualified model ID as their key.
  const mapped = new Set<string>();
  for (const [key, mapping] of Object.entries(getEnabledModelMappings())) {
    const routes: ModelRoute[] = [];
    for (const route of mapping.routes ?? [key]) {
      const { id, variant } =
        typeof route === "string" ? { id: route, variant: undefined } : route;
      const provider = providers.find((p) => id.startsWith(`${p.id}:`));
      if (!provider || mapped.has(id)) continue;
      mapped.add(id);
      routes.push({ id, provider: provider.name, variant });
    }
    const primary = routes[0];
    if (!primary) continue;
    const { name, description, reasoning, fast, experimental } = mapping;
    models.push({
      id: primary.id,
      icon: mapping.icon,
      name,
      description,
      reasoning,
      fast,
      experimental,
      routes,
    });
  }

  if (config.models.only_mapped) return models;
  for (const provider of providers) {
    const catalog = config.providers[provider.id]?.models ?? provider.models;
    for (const [modelId, model] of Object.entries(catalog)) {
      const id = `${provider.id}:${modelId}`;
      if (!mapped.has(id))
        models.push({
          ...model,
          id,
          routes: [{ id, provider: provider.name }],
        });
    }
  }
  return models;
}

export function isAvailableModel(id: string) {
  return getModels().some((model) =>
    model.routes.some((route) => route.id === id),
  );
}
