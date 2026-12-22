import { writeFileSync } from "node:fs";
import defaults from "@/server/utils/default-models.json";
import catalog from "@/server/utils/models.json";
import { effortLabels } from "@/utils/reasoning";

interface RouterModel {
  id: string;
  reasoning?: {
    supported_efforts?: string[] | null;
    mandatory?: boolean;
    default_effort?: string;
  };
}

interface GoModel {
  id: string;
  capabilities?: {
    reasoning?: {
      effort?: string[];
      default?: { type: string; value: string };
    };
  };
}

async function fetchCatalog<T>(url: string) {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  const { data } = (await response.json()) as { data: T[] };
  if (!data?.length) throw new Error(`Empty catalog at ${url}`);
  return data;
}

export function collectProfiles(router: RouterModel[], go: GoModel[]) {
  const known = new Set([
    ...Object.values(defaults).flatMap((m) =>
      m.routes.map((route) => (typeof route === "string" ? route : route.id)),
    ),
    ...Object.keys(catalog.openrouter.models).map((id) => `openrouter:${id}`),
    ...Object.keys(catalog["opencode-go"].models).map(
      (id) => `opencode-go:${id}`,
    ),
  ]);
  const profiles: Record<
    string,
    { efforts: string[]; defaultEffort?: string }
  > = {};
  const levels = Object.keys(effortLabels);
  function add(id: string, supported?: string[], preferred?: string) {
    if (!known.has(id)) return;
    const efforts = levels.filter((level) => supported?.includes(level));
    if (efforts.length)
      profiles[id] = {
        efforts,
        defaultEffort:
          preferred && efforts.includes(preferred) ? preferred : undefined,
      };
  }
  for (const { id, reasoning } of router) {
    // OpenRouter uses null for all levels and omission for no effort control.
    const allowed = reasoning?.supported_efforts;
    const efforts = allowed === null ? levels : allowed;
    add(
      `openrouter:${id}`,
      efforts?.filter((level) => level !== "none" || !reasoning?.mandatory),
      reasoning?.default_effort,
    );
  }
  for (const { id, capabilities } of go) {
    const reasoning = capabilities?.reasoning;
    add(
      `opencode-go:${id}`,
      reasoning?.effort,
      reasoning?.default?.type === "effort"
        ? reasoning.default.value
        : undefined,
    );
  }
  return Object.fromEntries(
    Object.entries(profiles).sort(([a], [b]) => a.localeCompare(b)),
  );
}

if (import.meta.main) {
  const [router, go] = await Promise.all([
    fetchCatalog<RouterModel>("https://openrouter.ai/api/v1/models"),
    fetchCatalog<GoModel>("https://opencode.ai/inference/go/v1/models"),
  ]);
  writeFileSync(
    "src/utils/reasoning-profiles.json",
    JSON.stringify(collectProfiles(router, go), null, 2) + "\n",
  );
}
