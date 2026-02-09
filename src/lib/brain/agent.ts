import { loadMemory, loadHistory, type ToolCall } from '$lib/server/memory';

const OLLAMA_URL = 'http://localhost:11434';
const MODEL = 'qwen3:8b';
const MAX_ITERATIONS = 5;

// Tool descriptions for the system prompt
const TOOL_DESCRIPTIONS = `
You have access to the following tools. To use a tool, respond with a fenced code block tagged "tool":

\`\`\`tool
{"name": "getSystemInfo"}
\`\`\`

\`\`\`tool
{"name": "getCurrentTime"}
\`\`\`

\`\`\`tool
{"name": "getMemory"}
\`\`\`

\`\`\`tool
{"name": "runCommand", "args": {"cmd": "your shell command here"}}
\`\`\`

\`\`\`tool
{"name": "readFile", "args": {"path": "/absolute/path/to/file"}}
\`\`\`

\`\`\`tool
{"name": "saveMemory", "args": {"key": "keyname", "value": "value to store"}}
\`\`\`

\`\`\`tool
{"name": "deleteMemory", "args": {"key": "keyname"}}
\`\`\`

Rules:
- You may call multiple tools in one response by including multiple tool blocks.
- After tools execute, you'll see results and can call more tools or give a final answer.
- When you have enough information, respond naturally in markdown WITHOUT tool blocks.
- Be concise but helpful. Use markdown formatting for readability.
`.trim();

function buildSystemPrompt(): string {
	const memory = loadMemory();
	const memorySection =
		Object.keys(memory).length > 0
			? `\n\nYour saved memories:\n${Object.entries(memory)
					.map(([k, v]) => `- **${k}**: ${v}`)
					.join('\n')}`
			: '\n\nYou have no saved memories yet.';

	return `You are SKAgent, an AI assistant running inside a SvelteKit application. You can interact with the local system through tools. You are helpful, concise, and technical.${TOOL_DESCRIPTIONS}${memorySection}`;
}

interface OllamaMessage {
	role: 'system' | 'user' | 'assistant';
	content: string;
}

async function callOllama(messages: OllamaMessage[]): Promise<string> {
	const res = await fetch(`${OLLAMA_URL}/api/chat`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			model: MODEL,
			messages,
			stream: false,
			options: { temperature: 0.7, num_predict: 2048 }
		})
	});

	if (!res.ok) {
		throw new Error(`Ollama error: ${res.status} ${await res.text()}`);
	}

	const data = await res.json();
	return data.message?.content ?? '';
}

export async function checkOllamaStatus(): Promise<{ online: boolean; model: string }> {
	try {
		const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(3000) });
		if (!res.ok) return { online: false, model: MODEL };
		const data = await res.json();
		const models: Array<{ name: string }> = data.models ?? [];
		const hasModel = models.some((m) => m.name.startsWith(MODEL.split(':')[0]));
		return { online: true, model: hasModel ? MODEL : 'not installed' };
	} catch {
		return { online: false, model: MODEL };
	}
}

// Parse ```tool blocks from LLM response
function parseToolCalls(text: string): Array<{ name: string; args: Record<string, string> }> {
	const toolPattern = /```tool\s*\n([\s\S]*?)```/g;
	const calls: Array<{ name: string; args: Record<string, string> }> = [];
	let match;
	while ((match = toolPattern.exec(text)) !== null) {
		try {
			const parsed = JSON.parse(match[1].trim());
			calls.push({
				name: parsed.name,
				args: parsed.args ?? {}
			});
		} catch {
			// Skip malformed tool blocks
		}
	}
	return calls;
}

// Strip tool blocks from response to get the "thought" text
function stripToolBlocks(text: string): string {
	return text.replace(/```tool\s*\n[\s\S]*?```/g, '').trim();
}

// Execute a tool call server-side by importing the remote functions directly
async function executeTool(name: string, args: Record<string, string>): Promise<unknown> {
	// We import the actual server-side functions
	// Since remote functions run on the server, we can call their underlying implementations
	const tools = await import('$lib/tools.remote');

	switch (name) {
		case 'getSystemInfo': {
			const query = tools.getSystemInfo();
			return await query;
		}
		case 'getCurrentTime': {
			const query = tools.getCurrentTime();
			return await query;
		}
		case 'getMemory': {
			const query = tools.getMemory();
			return await query;
		}
		case 'runCommand':
			return await tools.runCommand(args as { cmd: string });
		case 'readFile':
			return await tools.readFile(args as { path: string });
		case 'saveMemory':
			return await tools.saveMemory(args as { key: string; value: string });
		case 'deleteMemory':
			return await tools.deleteMemory(args as { key: string });
		default:
			return { error: `Unknown tool: ${name}` };
	}
}

export interface AgentResult {
	reply: string;
	toolCalls: ToolCall[];
	thoughts: string[];
}

export async function runAgent(userMessage: string): Promise<AgentResult> {
	// Check Ollama status first
	const status = await checkOllamaStatus();
	if (!status.online) {
		return {
			reply:
				"I can't reach Ollama right now — it appears to be offline. You can still use the quick action buttons to run tools directly! Start Ollama with `ollama serve` and pull the model with `ollama pull qwen3:8b`.",
			toolCalls: [],
			thoughts: ['Ollama is offline, returning fallback message']
		};
	}

	// Build conversation context
	const history = loadHistory();
	const messages: OllamaMessage[] = [{ role: 'system', content: buildSystemPrompt() }];

	// Add recent history (last 10 messages for context)
	for (const msg of history.slice(-10)) {
		messages.push({ role: msg.role, content: msg.content });
	}

	messages.push({ role: 'user', content: userMessage });

	const allToolCalls: ToolCall[] = [];
	const thoughts: string[] = [];

	for (let i = 0; i < MAX_ITERATIONS; i++) {
		const response = await callOllama(messages);
		const toolRequests = parseToolCalls(response);
		const thought = stripToolBlocks(response);

		if (thought) {
			thoughts.push(thought);
		}

		// No tool calls — this is the final response
		if (toolRequests.length === 0) {
			return { reply: response, toolCalls: allToolCalls, thoughts };
		}

		// Execute all tool calls
		const toolResults: string[] = [];
		for (const tc of toolRequests) {
			try {
				const result = await executeTool(tc.name, tc.args);
				const resultStr = JSON.stringify(result, null, 2);
				allToolCalls.push({ tool: tc.name, args: tc.args, result: resultStr });
				toolResults.push(`Tool "${tc.name}" result:\n${resultStr}`);
			} catch (err) {
				const errStr = `Error: ${(err as Error).message}`;
				allToolCalls.push({ tool: tc.name, args: tc.args, result: errStr });
				toolResults.push(`Tool "${tc.name}" error: ${errStr}`);
			}
		}

		// Feed results back to the LLM
		messages.push({ role: 'assistant', content: response });
		messages.push({ role: 'user', content: toolResults.join('\n\n') });
	}

	// Max iterations reached
	const lastThought = thoughts[thoughts.length - 1] ?? '';
	return {
		reply: lastThought || "I've been thinking about this but reached my iteration limit. Here's what I found so far.",
		toolCalls: allToolCalls,
		thoughts
	};
}
