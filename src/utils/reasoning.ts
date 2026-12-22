import snapshot from "./reasoning-profiles.json";

// Keep the provider ID in the key. Even identical model versions can expose
// different reasoning controls through different APIs.
export const effortLabels = {
  none: "Off",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "XHigh",
  max: "Max",
};

export type ReasoningEffort = keyof typeof effortLabels;

interface ReasoningProfile {
  efforts: ReasoningEffort[];
  defaultEffort?: ReasoningEffort;
}

// Generated from both provider catalogs by bun run fetch:efforts.
const profiles = snapshot as Record<string, ReasoningProfile>;

export function reasoningProfile(model: string) {
  return profiles[model];
}

export function resolveEffort(model: string, requested: unknown) {
  const profile = reasoningProfile(model);
  const value = requested === "off" ? "none" : requested;
  return (
    profile?.efforts.find((effort) => effort === value) ??
    profile?.defaultEffort
  );
}
