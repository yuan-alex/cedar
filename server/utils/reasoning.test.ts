/// <reference types="bun" />
import { expect, test } from "bun:test";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { streamText } from "ai";

import { reasoningProfile, resolveEffort } from "@/utils/reasoning";
import { getChatProviderOptions } from "./inference";

const routes = [
  "openrouter:openai/gpt-5",
  "opencode-go:kimi-k3.1-pro",
  "opencode-go:deepseek-v4.1-flash",
  "opencode-go:deepseek-v4.1-flash-fast",
  "opencode-go:hy4",
  "openrouter:moonshotai/kimi-k3.1-pro",
  "openrouter:deepseek/deepseek-v4.1-flash-1214",
  "openrouter:tencent/hy4",
  "openrouter:mistralai/mistral-5-flash",
  "openrouter:amazon/ergo-1.0",
  "openrouter:meta/muse-glimmer-1.5",
  "openrouter:thinkingmachines/inkling-2-small",
  "openrouter:qwen/qwen4-35b-a3b",
  "openrouter:reflection/beam-1.0-501b-a23b",
];

test("legacy OpenRouter routes retain their supported effort controls", () => {
  expect(reasoningProfile("openrouter:openai/gpt-5")?.efforts).toEqual([
    "minimal",
    "low",
    "medium",
    "high",
  ]);
  expect(resolveEffort("openrouter:openai/gpt-5", "high")).toBe("high");
  expect(resolveEffort("openrouter:openai/gpt-5", "none")).toBe("medium");
});

test("switching providers cannot carry over an unsupported effort", () => {
  expect(resolveEffort("openrouter:tencent/hy4", "low")).toBe("low");
  expect(resolveEffort("opencode-go:hy4", "low")).toBeUndefined();
  expect(resolveEffort("opencode-go:hy4", "off")).toBe("none");
  expect(resolveEffort("opencode-go:kimi-k3.1-pro", "none")).toBe("max");
  expect(resolveEffort("openrouter:mistralai/mistral-5-flash", "medium")).toBe(
    "high",
  );
  expect(resolveEffort("openrouter:qwen/qwen4-35b-a3b", "xhigh")).toBe("xhigh");
  expect(reasoningProfile("openrouter:amazon/ergo-1.0")).toBeUndefined();
});

for (const route of routes) {
  test(`serializes supported efforts for ${route}`, async () => {
    const [provider, id] = route.split(":");
    if (!provider || !id) throw new Error("Invalid test route");
    let payload = "";
    const model = createOpenAICompatible({
      name: provider,
      baseURL: "https://example.invalid",
      fetch: Object.assign(
        async (_: unknown, init?: RequestInit) => {
          payload = String(init?.body);
          return new Response(
            'data: {"choices":[{"index":0,"delta":{"content":"ok"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
            { headers: { "content-type": "text/event-stream" } },
          );
        },
        { preconnect() {} },
      ),
    })(id);
    const profile = reasoningProfile(route);
    for (const requested of [
      ...(profile?.efforts ?? []),
      undefined,
      "invalid",
    ]) {
      const result = streamText({
        model,
        prompt: "test",
        maxRetries: 0,
        providerOptions: getChatProviderOptions(route, requested),
      });
      expect(await result.text).toBe("ok");
      const body = JSON.parse(payload);
      const expected =
        !requested || requested === "invalid"
          ? profile?.defaultEffort
          : requested;
      if (provider === "opencode-go") {
        expect(body.reasoning_effort).toBe(expected);
        expect(body.reasoning).toBeUndefined();
      } else {
        expect(body.reasoning).toEqual(
          expected ? { effort: expected } : undefined,
        );
        expect(body.reasoning_effort).toBeUndefined();
        expect(body.provider.zdr).toBe(true);
      }
    }
  });
}
