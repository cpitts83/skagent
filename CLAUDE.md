# SKAgent — SvelteKit Agent Runtime

SKAgent is an AI agent that runs *inside* a SvelteKit application. SvelteKit is not just the web framework — it **is** the agent runtime. Remote Functions replace REST APIs, the server-side module system is the tool registry, and the Svelte 5 UI is the control surface.

## Commands

All commands run from `skagent/`. Package manager is **pnpm**.

```
pnpm dev          # Start dev server (port 5173)
pnpm build        # Production build (adapter-node)
pnpm preview      # Preview production build
pnpm check        # Type-check with svelte-check
pnpm test:unit    # Vitest unit tests (browser mode via Playwright)
pnpm test:e2e     # Playwright end-to-end tests
pnpm test         # Run both unit + e2e
```

## Architecture — Three Layers

```
Interface (Svelte 5 UI)
    ↕ Remote Functions (query/command)
Brain (agent loop + LLM)
    ↕ direct import
Hands (tool implementations)
```

### Interface → `src/routes/+page.svelte`
Chat UI with message history, quick-action buttons, and a status bar showing Ollama connectivity and memory count. Uses semantic HTML (`article`, `header`, `nav`, `ol`, `section`, `blockquote`, `output`, `aside`, `footer`).

### Brain → `src/lib/brain/agent.ts`
Agentic loop that calls Ollama (`qwen3:8b`), parses ` ```tool``` ` fenced blocks from the LLM response, executes the matching tool, feeds results back, and iterates up to `MAX_ITERATIONS` (5). Returns the final reply, all tool calls, and intermediate "thoughts."

### Hands → `src/lib/tools.remote.ts`
Seven tools exported as Remote Functions:

| Tool | Type | Purpose |
|------|------|---------|
| `getSystemInfo` | query | OS, CPU, memory, Node version |
| `getCurrentTime` | query | ISO/local/unix timestamps + timezone |
| `getMemory` | query | List all saved key-value memories |
| `runCommand` | command | Execute a shell command (10s timeout, blocklist) |
| `readFile` | command | Read a file or list a directory (<100 KB) |
| `saveMemory` | command | Persist a key-value pair |
| `deleteMemory` | command | Remove a key-value pair |

### Glue — Remote Functions

`src/lib/chat.remote.ts` wires the UI to the brain:

- `chat` (command) — accepts a user message, runs the agent loop, persists both messages, returns the assistant response
- `getHistory` (query) — returns the last 50 conversation messages
- `getAgentStatus` (query) — Ollama online/offline status + memory count

Remote Functions use `query()` for read-only operations and `command()` for mutations, both imported from `$app/server`. Input is validated with **valibot** schemas.

### Persistence → `src/lib/server/memory.ts`
JSON files in `data/` (git-ignored):
- `data/memory.json` — agent key-value memory store
- `data/history.json` — conversation history (capped at 50 messages)

### Components
- `src/lib/components/ToolResult.svelte` — renders a single tool call + result
- `src/lib/components/AgentThoughts.svelte` — shows the agent's intermediate reasoning

## Conventions

1. **Semantic HTML only** — use `article`, `section`, `nav`, `header`, `footer`, `ol`, `li`, `blockquote`, `dl/dt/dd`, `time`, `output`, `samp`, `details/summary`, `aside`, etc. No generic `<div>` soup.
2. **Svelte 5 runes** — `$state()`, `$derived()`, `$effect()`, `$props()`. No legacy `let`-based reactivity.
3. **Keyed each blocks** — always `{#each items as item (item.id)}`.
4. **Valibot for validation** — every `command()` Remote Function validates its input with a valibot schema.
5. **mdsvex enabled** — `.svx` files are supported; useful for rendering agent markdown responses.

## Experimental Features (must stay enabled)

In `svelte.config.js`:

```js
kit: { experimental: { remoteFunctions: true } }
compilerOptions: { experimental: { async: true } }
```

Both are required. `remoteFunctions` powers the entire client-server communication. `async` enables top-level await in Svelte components.

## Ollama Dependency

The brain layer requires a running Ollama instance at `http://localhost:11434` with the `qwen3:8b` model pulled.

```
ollama serve            # start the server
ollama pull qwen3:8b    # download the model
```

When Ollama is offline, the agent returns a graceful fallback message and the UI quick-action buttons still work (they call tools directly via Remote Functions, bypassing the LLM).

## Design System

Dark theme with these core tokens:

| Token | Value | Usage |
|-------|-------|-------|
| Background | `#0a0a0f` | Page / code blocks |
| Surface | `#1a1a2e` | Cards, input fields, header border |
| Border | `#2a2a4a` | Subtle borders, hover states |
| Text | `#eee` / `#ddd` / `#ccc` | Primary / secondary / muted |
| Accent (red) | `#e94560` | Logo accent, send button, user bubbles, error states |
| Accent (blue) | `#53c5ff` | Focus rings, inline code, thinking dots, hover borders |
| Success | `#4ade80` | Ollama-online indicator |

## Svelte MCP Server

A Svelte MCP server is available in this environment. Use `list-sections` to discover documentation, `get-documentation` to fetch it, and `svelte-autofixer` to lint Svelte components before finalizing. Consult it for any Svelte 5 or SvelteKit questions.
