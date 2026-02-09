# SKAgent

An AI agent that runs inside a SvelteKit application. SvelteKit isn't just the web framework — it *is* the agent runtime. Remote Functions replace REST APIs, the server-side module system is the tool registry, and the Svelte 5 UI is the control surface.

## Quick Start

Requires [Node.js](https://nodejs.org/) 20+ and [Ollama](https://ollama.com/).

```sh
# Install dependencies
pnpm install

# Pull the LLM model
ollama pull qwen3:8b

# Start the dev server
pnpm dev
```

Open [localhost:5173](http://localhost:5173). If Ollama is running, you can chat with the agent. If it's offline, quick-action buttons still work.

## Architecture

```
Interface (Svelte 5 UI)
    ↕ Remote Functions (query/command)
Brain (agent loop + Ollama)
    ↕ direct import
Hands (7 tools: system info, time, shell, files, memory)
```

- **Interface** — Chat UI with message history, quick actions, and Ollama status indicator
- **Brain** — Agentic loop that calls Ollama, parses tool requests from the response, executes them, and iterates
- **Hands** — Seven tools exported as SvelteKit Remote Functions, validated with valibot

See [CLAUDE.md](CLAUDE.md) for the full architecture reference.

## Commands

```sh
pnpm dev          # Dev server (port 5173)
pnpm build        # Production build (adapter-node)
pnpm preview      # Preview production build
pnpm check        # Type-check
pnpm test:unit    # Vitest unit tests
pnpm test:e2e     # Playwright e2e tests
pnpm test         # Both
```

## Tools

The agent has access to seven tools:

| Tool | Description |
|------|-------------|
| `getSystemInfo` | OS, CPU, memory, Node version |
| `getCurrentTime` | Timestamps and timezone |
| `getMemory` | List saved memories |
| `runCommand` | Execute a shell command |
| `readFile` | Read a file or list a directory |
| `saveMemory` | Persist a key-value pair |
| `deleteMemory` | Remove a key-value pair |

## License

[MIT](LICENSE) — Cleveland C Pitts III
