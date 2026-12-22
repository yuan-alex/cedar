# <img src="src/public/images/cedar.png" alt="Cedar Logo" width="30"> Cedar

A modern, cross-platform chatbot interface built with React, TypeScript, and Tauri. Cedar provides a unified interface for interacting with multiple AI providers through an intuitive chat experience.

## Features

- **Multi-Provider Support**: Seamlessly switch between different AI providers
- **Cross-Platform**: Available as a web application and desktop app (via Tauri)
- **Modern UI**: Built with React and styled with Tailwind CSS
- **Real-time Chat**: Smooth, responsive conversation interface
- **Chat History**: Persistent chat threads and history management
- **MCP Integration**: Model Context Protocol support for enhanced AI interactions
- **Web Search Integration**: Powered by Parallel, Exa, or Tavily, enables AI models to search the web for current information and cite sources with automatic reference formatting

## Supported Providers

- OpenCode Go
- OpenRouter

### OpenCode Go

Create a personal API key in the [OpenCode Console](https://opencode.ai/auth) for the workspace with your [Go subscription](https://opencode.ai/docs/console/go/). Set `OPENCODE_API_KEY` in Cedar’s server environment and restart the server. In the chat model picker, search for **OpenCode Go**. If a model has multiple providers, select **OpenCode Go** in the next menu.

Cedar uses the server key for everyone on that instance. Chat and automatic titles use the selected model unless you configure a separate `models.title_generation` model. Check your workspace’s usage limits and balance settings before sharing access.

### Managing the model picker

Development and production share [nine default models](server/utils/default-models.json). Override the list with `modelMappings` in your configuration. Each entry represents one model. List equivalent provider IDs under `routes` in preference order. For example, Kimi has two routes.

```yaml
models:
  only_mapped: true
modelMappings:
  "moonshotai/kimi-k3.1-pro":
    name: "Kimi K3.1 Pro"
    reasoning: true
    routes:
      - "opencode-go:kimi-k3.1-pro"
      - "openrouter:moonshotai/kimi-k3.1-pro"
```

Cedar hides routes without a configured key. The picker shows each model once and asks you to choose a provider when several are available. The first available route is highlighted by default. Cedar remembers your selection and never retries a failed request through another provider. Set `models.only_mapped` to `false` to include unmapped catalog entries too.

Run `bun run fetch:efforts` after updating the catalog to refresh the shared OpenRouter and OpenCode Go reasoning settings. The app only offers effort levels published for that route.

### Model logos

Set `icon` to the filename without `.svg` in [provider-icons](src/public/images/provider-icons). Both the picker and the active model button use that icon across all routes. Use a monochrome SVG with a transparent background so it can invert in dark mode. The files are checked in and independent of `bun run fetch:models`.

The curated set uses [models.dev](https://models.dev) for DeepSeek, Mistral, Meta, Thinking Machines, Alibaba and Reflection, [LobeHub](https://github.com/lobehub/lobe-icons) for Kimi and Hunyuan, and [Simple Icons](https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/amazon.svg) for Amazon.

## Web Search Integration

Cedar includes optional web search capabilities powered by Parallel, Exa, or Tavily. When enabled, AI models can search the web for current information, recent articles, and up-to-date facts during conversations.

### Setup

To enable web search, set one server-side API key. Cedar uses the first configured provider in this order — Parallel, Exa, then Tavily. Parallel uses fast search with up to 10 results and Extract for full pages.

```env
# Pick one
PARALLEL_API_KEY=your_parallel_api_key_here
EXA_API_KEY=your_exa_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
```

Once configured, the web search toggle will appear in the chat interface. The feature is automatically available to all AI models when enabled for a conversation.

## Deployment

### Prerequisites

- Bun runtime
- PostgreSQL server
- API keys for your chosen AI providers

### Production Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd cedar
   ```

2. **Install dependencies**

   ```bash
   bun install
   ```

3. **Set up environment variables**

   ```env
    # Database
    DATABASE_URL=postgresql://username:password@localhost:5432/cedar

    # Authentication
    BETTER_AUTH_SECRET=...
    BETTER_AUTH_URL=... # base url of your cedar deployment

    # AI Provider Configuration
    OPENROUTER_API_KEY= # OpenRouter
    OPENCODE_API_KEY=... # OpenCode Go

    # Web Search (Optional — set one)
    PARALLEL_API_KEY=... # Parallel Search and Extract
    EXA_API_KEY=...    # Exa AI API key for web search functionality
    TAVILY_API_KEY=... # Tavily API key (alternative to Exa)
   ```

4. **Set up the database**

   ```bash
   bun run db:migrate
   ```

5. **Build for production**

   ```bash
   bun run build
   ```

6. **Start the production server**

   ```bash
   bun run start
   ```

### Desktop Application

To build the desktop application:

```bash
bun run tauri build
```
