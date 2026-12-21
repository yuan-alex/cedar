import { expect, test } from "bun:test";
import defaults from "./default-models.json";
import { getModels, isAvailableModel } from "./providers";

const direct = { OPENAI_API_KEY: "test", ANTHROPIC_API_KEY: "test" };

test("direct keys never add rows to the nine curated choices", () => {
  const choices = getModels({
    ...direct,
    OPENCODE_API_KEY: "test",
    OPENROUTER_API_KEY: "test",
  });
  expect(choices.map((choice) => choice.name)).toEqual(
    Object.values(defaults).map((m) => m.name),
  );
  expect(choices).toHaveLength(9);
  expect(choices.flatMap((choice) => choice.routes)).toHaveLength(13);
  expect(getModels({ ...direct, OPENCODE_API_KEY: "test" })).toHaveLength(3);
  expect(getModels({ ...direct, OPENROUTER_API_KEY: "test" })).toHaveLength(9);
});

test("unconfigured or removed providers cannot serve messages", () => {
  expect(getModels(direct)).toEqual([]);
  expect(getModels({})).toEqual([]);
  expect(isAvailableModel("")).toBe(false);
  expect(isAvailableModel("openrouter:unavailable")).toBe(false);
});

test("DeepSeek Fast is an opt-in Go variant, never an OpenRouter route", () => {
  const go = getModels({ OPENCODE_API_KEY: "test" }).find(
    (m) => m.icon === "deepseek",
  );
  expect(go?.id).toBe("opencode-go:deepseek-v4.1-flash");
  expect(go?.routes[1]).toMatchObject({
    id: "opencode-go:deepseek-v4.1-flash-fast",
    variant: "Fast",
  });
  const router = getModels({ OPENROUTER_API_KEY: "test" }).find(
    (m) => m.icon === "deepseek",
  );
  expect(router?.routes).toHaveLength(1);
  expect(router?.routes[0]?.variant).toBeUndefined();
});
