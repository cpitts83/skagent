import * as v from 'valibot';
import { query, command } from '$app/server';
import { loadHistory, appendMessage, loadMemory, type Message } from '$lib/server/memory';
import { runAgent, checkOllamaStatus } from '$lib/brain/agent';

// Send a message and get agent response
export const chat = command(
	v.object({ message: v.string() }),
	async ({ message }): Promise<Message> => {
		// Save user message
		appendMessage({
			role: 'user',
			content: message,
			timestamp: Date.now()
		});

		// Run agent loop
		const result = await runAgent(message);

		// Save assistant message
		const assistantMsg: Message = {
			role: 'assistant',
			content: result.reply,
			toolCalls: result.toolCalls,
			thoughts: result.thoughts,
			timestamp: Date.now()
		};
		appendMessage(assistantMsg);

		return assistantMsg;
	}
);

// Get conversation history
export const getHistory = query(async (): Promise<Message[]> => {
	return loadHistory();
});

// Get agent status (Ollama online, memory count)
export const getAgentStatus = query(async () => {
	const ollama = await checkOllamaStatus();
	const memory = loadMemory();
	return {
		ollama,
		memoryCount: Object.keys(memory).length
	};
});
