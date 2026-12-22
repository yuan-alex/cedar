import { tavily, type TavilyClient } from "@tavily/core";
import type { Tool } from "ai";
import { tool } from "ai";
import Exa from "exa-js";
import Parallel from "parallel-web";
import { z } from "zod";

interface WebSearchResult {
  title: string;
  url: string;
  text?: string; // Full content (from fetchWebContent)
  snippet?: string; // Preview snippet (from webSearch with contents: false)
  publishedDate?: string;
  author?: string;
}

interface WebSearchResponse {
  results: WebSearchResult[];
}

function getProvider() {
  if (Bun.env.PARALLEL_API_KEY) return "parallel";
  if (Bun.env.EXA_API_KEY) return "exa";
  if (Bun.env.TAVILY_API_KEY) return "tavily";
  return null;
}

export function isWebSearchAvailable(): boolean {
  return getProvider() !== null;
}

function getExaClient(): Exa {
  const apiKey = Bun.env.EXA_API_KEY;
  if (!apiKey) {
    throw new Error("EXA_API_KEY is not configured");
  }
  return new Exa(apiKey);
}

async function exaSearch(
  query: string,
  options: { type: "fast" | "neural"; numResults: number },
): Promise<WebSearchResult[]> {
  const exa = getExaClient();
  const response = await exa.search(query, {
    type: options.type,
    numResults: options.numResults,
    moderation: true,
  });

  return (response.results || [])
    .filter(
      (item): item is typeof item & { title: string } =>
        item.title !== null &&
        typeof item.title === "string" &&
        typeof item.url === "string",
    )
    .map((item) => ({
      title: item.title,
      url: item.url,
      ...(item.publishedDate ? { publishedDate: item.publishedDate } : {}),
      ...(item.author ? { author: item.author } : {}),
    }));
}

async function exaFetchContents(urls: string[]): Promise<{
  results: WebSearchResult[];
  errors: string[];
}> {
  const exa = getExaClient();
  const response = await exa.getContents(urls, { text: true });

  type ExaContentResult = {
    id?: string;
    title?: string | null;
    url: string;
    text?: string;
    publishedDate?: string;
    author?: string;
  };
  type ExaContentResponse = {
    results?: ExaContentResult[];
    statuses?: Array<{
      id: string;
      status: string;
      error?: { tag?: string; httpStatusCode?: number };
    }>;
  };

  const responseData = response as ExaContentResponse;

  const results: WebSearchResult[] = (responseData.results || [])
    .filter(
      (
        item,
      ): item is {
        title: string;
        url: string;
        text: string;
        publishedDate?: string;
        author?: string;
      } =>
        typeof item.title === "string" &&
        item.title !== null &&
        typeof item.url === "string" &&
        typeof item.text === "string",
    )
    .map((item) => ({
      title: item.title ?? "Untitled",
      url: item.url,
      text: item.text ?? "",
      ...(item.publishedDate ? { publishedDate: item.publishedDate } : {}),
      ...(item.author ? { author: item.author } : {}),
    }));

  const errors = (responseData.statuses ?? [])
    .filter((s) => s.status === "error")
    .map((e) => `${e.id}: ${e.error?.tag || "unknown"}`);

  return { results, errors };
}

function getTavilyClient(): TavilyClient {
  const apiKey = Bun.env.TAVILY_API_KEY;
  if (!apiKey) {
    throw new Error("TAVILY_API_KEY is not configured");
  }
  return tavily({ apiKey });
}

async function tavilySearch(
  query: string,
  options: { type: "fast" | "neural"; numResults: number },
): Promise<WebSearchResult[]> {
  const tvly = getTavilyClient();
  const response = await tvly.search(query, {
    maxResults: options.numResults,
    searchDepth: options.type === "neural" ? "advanced" : "basic",
  });

  return (response.results ?? []).map((item) => ({
    title: item.title,
    url: item.url,
    ...(item.content ? { snippet: item.content } : {}),
    ...(item.publishedDate ? { publishedDate: item.publishedDate } : {}),
  }));
}

async function tavilyFetchContents(urls: string[]): Promise<{
  results: WebSearchResult[];
  errors: string[];
}> {
  const tvly = getTavilyClient();
  const response = await tvly.extract(urls);

  const results: WebSearchResult[] = (response.results ?? []).map((item) => ({
    title: item.title ?? item.url,
    url: item.url,
    text: item.rawContent,
  }));

  const errors = (response.failedResults ?? []).map(
    (e) => `${e.url}: ${e.error}`,
  );

  return { results, errors };
}

async function parallelSearch(
  query: string,
  options: { numResults: number },
): Promise<WebSearchResult[]> {
  const response = await new Parallel().search({
    search_queries: [query],
    mode: "fast",
    // Additional results beyond ten are billed separately.
    advanced_settings: { max_results: Math.min(options.numResults, 10) },
  });
  if (response.warnings?.length) {
    console.warn("Parallel adjusted the search request", response.warnings);
  }
  return response.results.map(({ url, title, excerpts, publish_date }) => ({
    url,
    title: title || url,
    ...(excerpts[0] ? { snippet: excerpts[0] } : {}),
    ...(publish_date ? { publishedDate: publish_date } : {}),
  }));
}

async function parallelFetchContents(urls: string[]) {
  const response = await new Parallel().extract({
    urls,
    advanced_settings: { full_content: true },
  });
  if (response.warnings?.length) {
    console.warn("Parallel adjusted the extraction request", response.warnings);
  }
  const errors = response.errors.map((e) => `${e.url}: ${e.error_type}`);
  const results: WebSearchResult[] = [];
  for (const { url, title, full_content, publish_date } of response.results) {
    if (!full_content) {
      errors.push(`${url}: no full content`);
      continue;
    }
    results.push({
      url,
      title: title || url,
      text: full_content,
      ...(publish_date ? { publishedDate: publish_date } : {}),
    });
  }
  return { results, errors };
}

const providers = {
  parallel: { search: parallelSearch, fetchContents: parallelFetchContents },
  exa: { search: exaSearch, fetchContents: exaFetchContents },
  tavily: { search: tavilySearch, fetchContents: tavilyFetchContents },
};

function requireProvider() {
  const provider = getProvider();
  if (!provider) {
    throw new Error(
      "Web search is not configured (set PARALLEL_API_KEY, EXA_API_KEY or TAVILY_API_KEY)",
    );
  }
  return providers[provider];
}

export function createCleanedWebSearch(options?: {
  type?: "fast" | "neural";
  numResults?: number;
}): Tool<{ query: string }, unknown> {
  return tool({
    description:
      "Search the web for current information. Returns relevant web pages with metadata (title, URL, author, published date). Use this to find up-to-date information, recent articles, or current facts. Use fetchWebContent to get full text content for specific URLs.",
    inputSchema: z.object({
      query: z.string().describe("The search query to find relevant web pages"),
    }),
    execute: async ({ query }: { query: string }) => {
      try {
        // Cap at 25 to avoid expensive tier on Exa (26-100 results costs $25 vs $5).
        const numResults = Math.min(options?.numResults ?? 15, 25);
        const type = options?.type ?? "fast";

        const results = await requireProvider().search(query, {
          type,
          numResults,
        });
        return { results } as WebSearchResponse;
      } catch (error) {
        console.error("Error performing web search:", error);
        throw error;
      }
    },
  } as Tool<{ query: string }, unknown>);
}

/**
 * Creates a tool to fetch full content for specific URLs.
 * This should be called selectively after webSearch to get detailed content
 * only for the most relevant results (typically 1-3 URLs).
 *
 * @returns A tool that fetches content from specified URLs
 */
export function createFetchWebContentTool(): Tool<{ urls: string[] }, unknown> {
  return tool({
    description:
      "Fetch full content from specific URLs. Use this after webSearch to get detailed content for the most relevant results. Only fetch content when you need detailed information beyond what the snippets provide.",
    inputSchema: z.object({
      urls: z
        .array(z.url())
        .min(1)
        .max(10)
        .describe("Array of URLs to fetch full content from."),
    }),
    execute: async ({ urls }: { urls: string[] }) => {
      try {
        const { results, errors } = await requireProvider().fetchContents(urls);

        if (errors.length > 0) {
          console.warn("Some URLs failed to fetch:", errors);
        }

        return { results };
      } catch (error) {
        console.error("Error fetching web content:", error);
        throw error;
      }
    },
  } as Tool<{ urls: string[] }, unknown>);
}
