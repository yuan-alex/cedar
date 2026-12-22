import type { ICedarProvider, IProvider } from "@/server/utils/providers";

const MODEL_REGISTRY_BASE_URL = process.env.MODEL_REGISTRY_BASE_URL;
if (!MODEL_REGISTRY_BASE_URL) {
  throw new Error("MODEL_REGISTRY_BASE_URL is not set");
}

interface GoModel {
  id: string;
  name: string;
  type: string;
  go: { monthly_usage: { go: number } | null };
  capabilities: { reasoning: { supported: boolean } };
}

// The Go catalog includes non-chat models and free offers outside the subscription.
export function openCodeGoProvider(data: GoModel[]): ICedarProvider {
  const models = data
    .filter((model) => model.type === "chat" && model.go.monthly_usage?.go)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(({ id, name, capabilities }) => [
      id,
      {
        id,
        name: `${name} (OpenCode Go)`,
        reasoning: capabilities.reasoning.supported,
      },
    ]);

  if (!models.length) throw new Error("No OpenCode Go chat models found");
  return {
    id: "opencode-go",
    env: ["OPENCODE_API_KEY"],
    name: "OpenCode Go",
    models: Object.fromEntries(models),
  };
}

async function fetchAndGroupModels() {
  try {
    const response = await fetch(`${MODEL_REGISTRY_BASE_URL}/api.json`);
    const data = (await response.json()) as Record<string, IProvider>;

    const router = data.openrouter;
    if (!router?.models) throw new Error("Missing OpenRouter catalog");
    const models = Object.entries(router.models)
      .filter(
        ([id, model]) =>
          !id.endsWith(":free") && !model.modalities?.output?.includes("image"),
      )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, model]) => [
        id,
        { id: model.id, name: model.name, reasoning: model.reasoning },
      ]);
    if (!models.length) throw new Error("No OpenRouter chat models found");

    const goResponse = await fetch(
      "https://opencode.ai/inference/go/v1/models",
    );
    if (!goResponse.ok)
      throw new Error(`OpenCode Go catalog: ${goResponse.status}`);
    const goCatalog = (await goResponse.json()) as { data: GoModel[] };
    return {
      "opencode-go": openCodeGoProvider(goCatalog.data),
      openrouter: {
        id: "openrouter",
        env: router.env,
        name: router.name,
        models: Object.fromEntries(models),
      },
    } satisfies Record<string, ICedarProvider>;
  } catch (error) {
    console.error("Fetch error:", error);
    throw error;
  }
}

export { fetchAndGroupModels };

if (import.meta.main) {
  fetchAndGroupModels()
    .then((models) => process.stdout.write(JSON.stringify(models, null, 2)))
    .catch(() => process.exit(1));
}
