<script lang="ts">
	import { chat, getHistory, getAgentStatus } from '$lib/chat.remote';
	import { getSystemInfo, getCurrentTime, getMemory } from '$lib/tools.remote';
	import ToolResult from '$lib/components/ToolResult.svelte';
	import AgentThoughts from '$lib/components/AgentThoughts.svelte';

	interface ToolCallData {
		tool: string;
		args: Record<string, string>;
		result: string;
	}

	interface MessageData {
		role: 'user' | 'assistant';
		content: string;
		toolCalls?: ToolCallData[];
		thoughts?: string[];
		timestamp: number;
	}

	let messages = $state<MessageData[]>([]);
	let inputText = $state('');
	let sending = $state(false);
	let messagesEnd: HTMLDivElement;

	// Status
	const status = getAgentStatus();

	// Load history on mount
	const historyQuery = getHistory();

	// Resolve history
	$effect(() => {
		historyQuery.then((h: MessageData[]) => {
			if (h && h.length > 0) messages = h;
		});
	});

	function scrollToBottom() {
		setTimeout(() => {
			messagesEnd?.scrollIntoView({ behavior: 'smooth' });
		}, 50);
	}

	async function sendMessage(text?: string) {
		const msg = text ?? inputText.trim();
		if (!msg || sending) return;

		inputText = '';
		sending = true;

		messages.push({
			role: 'user',
			content: msg,
			timestamp: Date.now()
		});
		scrollToBottom();

		try {
			const response = await chat({ message: msg });
			messages.push(response as MessageData);
		} catch (err) {
			messages.push({
				role: 'assistant',
				content: `Something went wrong: ${(err as Error).message}`,
				timestamp: Date.now()
			});
		} finally {
			sending = false;
			scrollToBottom();
		}
	}

	// Direct tool execution (quick actions bypass the LLM)
	async function quickAction(action: string) {
		if (sending) return;
		sending = true;

		messages.push({
			role: 'user',
			content: action,
			timestamp: Date.now()
		});
		scrollToBottom();

		try {
			let result: unknown;
			switch (action) {
				case 'System Info':
					result = await getSystemInfo();
					break;
				case 'Current Time':
					result = await getCurrentTime();
					break;
				case 'View Memory':
					result = await getMemory();
					break;
				default:
					await sendMessage(action);
					sending = false;
					return;
			}
			const toolCall: ToolCallData = {
				tool: action,
				args: {},
				result: JSON.stringify(result)
			};
			messages.push({
				role: 'assistant',
				content: '',
				toolCalls: [toolCall],
				timestamp: Date.now()
			});
		} catch (err) {
			messages.push({
				role: 'assistant',
				content: `Tool error: ${(err as Error).message}`,
				timestamp: Date.now()
			});
		} finally {
			sending = false;
			scrollToBottom();
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			sendMessage();
		}
	}
</script>

<section class="app">
	<header class="header">
		<nav class="header-inner">
			<h1 class="logo">SK<span class="accent">Agent</span></h1>
			<p class="subtitle">SvelteKit Agent Runtime</p>
		</nav>
	</header>

	<main class="messages" role="log" aria-label="Chat messages">
		<ol class="messages-inner">
			{#if messages.length === 0 && !sending}
				<li class="empty-state">
					<p class="empty-icon">&#x2726;</p>
					<h2 class="empty-title">What can I help with?</h2>
					<p class="empty-sub">I can run commands, read files, check system info, and remember things for you.</p>
					<nav class="quick-actions" aria-label="Quick actions">
						<button class="quick-btn" onclick={() => quickAction('System Info')}>
							&#x1f5a5; System Info
						</button>
						<button class="quick-btn" onclick={() => quickAction('Current Time')}>
							&#x1f552; Current Time
						</button>
						<button class="quick-btn" onclick={() => quickAction('View Memory')}>
							&#x1f9e0; View Memory
						</button>
						<button class="quick-btn" onclick={() => sendMessage('List files in the current directory')}>
							&#x1f4c1; List Files
						</button>
					</nav>
				</li>
			{/if}

			{#each messages as msg (msg.timestamp)}
				<li class="message" class:user={msg.role === 'user'} class:assistant={msg.role === 'assistant'}>
					{#if msg.role === 'user'}
						<blockquote class="msg-bubble user-bubble">
							{msg.content}
						</blockquote>
					{:else}
						<article class="msg-bubble assistant-bubble">
							{#if msg.thoughts && msg.thoughts.length > 0}
								<AgentThoughts thoughts={msg.thoughts} />
							{/if}

							{#if msg.toolCalls && msg.toolCalls.length > 0}
								{#each msg.toolCalls as toolCall, ti (ti)}
									<ToolResult {toolCall} />
								{/each}
							{/if}

							{#if msg.content}
								<section class="msg-text">{@html markdownToHtml(msg.content)}</section>
							{/if}
						</article>
					{/if}
				</li>
			{/each}

			{#if sending}
				<li class="message assistant">
					<article class="msg-bubble assistant-bubble">
						<output class="thinking" aria-label="Agent is thinking">
							<span class="dot"></span>
							<span class="dot"></span>
							<span class="dot"></span>
						</output>
					</article>
				</li>
			{/if}

			<li aria-hidden="true" bind:this={messagesEnd}></li>
		</ol>
	</main>

	<footer class="input-bar">
		<form class="input-inner" onsubmit={(e) => { e.preventDefault(); sendMessage(); }}>
			<textarea
				class="input-field"
				bind:value={inputText}
				onkeydown={handleKeydown}
				placeholder="Ask me anything..."
				rows="1"
				disabled={sending}
				aria-label="Message input"
			></textarea>
			<button class="send-btn" type="submit" disabled={sending || !inputText.trim()} aria-label="Send message">
				&#x2191;
			</button>
		</form>

		<aside class="status-bar" aria-label="Agent status">
			{#if status.loading}
				<span class="status-item">Checking status...</span>
			{:else if status.error}
				<span class="status-item status-err">Status unavailable</span>
			{:else}
				<span class="status-item" class:status-ok={status.current?.ollama.online} class:status-err={!status.current?.ollama.online}>
					{status.current?.ollama.online ? '\u25CF' : '\u25CB'} Ollama {status.current?.ollama.online ? 'online' : 'offline'}
				</span>
				<span class="status-item">
					&#x1f9e0; {status.current?.memoryCount ?? 0} memories
				</span>
			{/if}
		</aside>
	</footer>
</section>

<script lang="ts" module>
	// Simple markdown-ish to HTML (basic formatting)
	function markdownToHtml(text: string): string {
		return text
			// Code blocks
			.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre class="md-code"><code>$2</code></pre>')
			// Inline code
			.replace(/`([^`]+)`/g, '<code class="md-inline">$1</code>')
			// Bold
			.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
			// Italic
			.replace(/\*(.+?)\*/g, '<em>$1</em>')
			// Line breaks
			.replace(/\n/g, '<br>');
	}
</script>

<style>
	.app {
		display: flex;
		flex-direction: column;
		height: 100vh;
		max-width: 900px;
		margin: 0 auto;
	}

	/* Header */
	.header {
		padding: 16px 20px;
		border-bottom: 1px solid #1a1a2e;
	}
	.header-inner {
		display: flex;
		align-items: baseline;
		gap: 12px;
	}
	.logo {
		font-size: 1.4em;
		font-weight: 700;
		color: #eee;
	}
	.accent {
		color: #e94560;
	}
	.subtitle {
		font-size: 0.8em;
		color: #666;
	}

	/* Messages */
	.messages {
		flex: 1;
		overflow-y: auto;
		padding: 20px;
	}
	.messages-inner {
		display: flex;
		flex-direction: column;
		gap: 12px;
		list-style: none;
		padding: 0;
		margin: 0;
	}

	.message {
		display: flex;
	}
	.message.user {
		justify-content: flex-end;
	}

	.msg-bubble {
		max-width: 80%;
		border-radius: 12px;
		padding: 10px 14px;
	}
	.user-bubble {
		background: #e94560;
		color: white;
		border-bottom-right-radius: 4px;
	}
	.assistant-bubble {
		background: #1a1a2e;
		border: 1px solid #2a2a4a;
		border-bottom-left-radius: 4px;
		max-width: 90%;
	}

	.msg-text {
		font-size: 0.9em;
		line-height: 1.6;
		color: #ddd;
	}

	:global(.msg-text .md-code) {
		background: #0a0a0f;
		border-radius: 6px;
		padding: 10px;
		overflow-x: auto;
		margin: 8px 0;
		font-size: 0.85em;
	}
	:global(.msg-text .md-inline) {
		background: #0a0a0f;
		padding: 1px 5px;
		border-radius: 3px;
		font-size: 0.9em;
		color: #53c5ff;
	}

	/* Empty State */
	.empty-state {
		text-align: center;
		padding: 60px 20px;
	}
	.empty-icon {
		font-size: 3em;
		color: #e94560;
		margin-bottom: 12px;
	}
	.empty-title {
		font-size: 1.5em;
		font-weight: 600;
		color: #eee;
		margin-bottom: 6px;
	}
	.empty-sub {
		color: #888;
		font-size: 0.9em;
		margin-bottom: 24px;
	}
	.quick-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		justify-content: center;
	}
	.quick-btn {
		background: #1a1a2e;
		border: 1px solid #2a2a4a;
		border-radius: 20px;
		padding: 8px 16px;
		color: #ccc;
		font-size: 0.85em;
		cursor: pointer;
		transition: all 0.15s;
	}
	.quick-btn:hover {
		background: #2a2a4a;
		border-color: #53c5ff;
		color: #fff;
	}

	/* Thinking Animation */
	.thinking {
		display: flex;
		gap: 4px;
		padding: 4px 0;
	}
	.dot {
		width: 8px;
		height: 8px;
		background: #53c5ff;
		border-radius: 50%;
		animation: bounce 1.2s infinite;
	}
	.dot:nth-child(2) {
		animation-delay: 0.2s;
	}
	.dot:nth-child(3) {
		animation-delay: 0.4s;
	}
	@keyframes bounce {
		0%,
		80%,
		100% {
			transform: translateY(0);
		}
		40% {
			transform: translateY(-6px);
		}
	}

	/* Input Bar */
	.input-bar {
		padding: 12px 20px;
		border-top: 1px solid #1a1a2e;
	}
	.input-inner {
		display: flex;
		gap: 8px;
		align-items: flex-end;
	}
	.input-field {
		flex: 1;
		background: #1a1a2e;
		border: 1px solid #2a2a4a;
		border-radius: 12px;
		padding: 10px 14px;
		color: #eee;
		font-size: 0.9em;
		font-family: inherit;
		resize: none;
		outline: none;
		transition: border-color 0.15s;
		min-height: 42px;
		max-height: 120px;
	}
	.input-field:focus {
		border-color: #53c5ff;
	}
	.input-field:disabled {
		opacity: 0.5;
	}
	.send-btn {
		width: 42px;
		height: 42px;
		border-radius: 12px;
		background: #e94560;
		border: none;
		color: white;
		font-size: 1.2em;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: opacity 0.15s;
		flex-shrink: 0;
	}
	.send-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.send-btn:not(:disabled):hover {
		opacity: 0.85;
	}

	/* Status Bar */
	.status-bar {
		display: flex;
		gap: 16px;
		padding-top: 8px;
		font-size: 0.7em;
	}
	.status-item {
		color: #666;
	}
	.status-ok {
		color: #4ade80;
	}
	.status-err {
		color: #e94560;
	}
</style>
