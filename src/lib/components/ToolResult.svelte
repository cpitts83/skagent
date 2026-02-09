<script lang="ts">
	interface ToolCallData {
		tool: string;
		args: Record<string, string>;
		result: string;
	}

	let { toolCall }: { toolCall: ToolCallData } = $props();

	let parsed = $derived((() => {
		try {
			return JSON.parse(toolCall.result);
		} catch {
			return null;
		}
	})());

	let toolType = $derived(parsed?.tool ?? toolCall.tool);
</script>

<article class="tool-result">
	{#if toolType === 'getSystemInfo' && parsed}
		<header class="tool-header">
			<span class="tool-icon">&#x1f5a5;</span>
			<strong class="tool-label">System Info</strong>
		</header>
		<dl class="stat-grid">
			<figure class="stat-card">
				<dt class="stat-label">Platform</dt>
				<dd class="stat-value">{parsed.platform}</dd>
			</figure>
			<figure class="stat-card">
				<dt class="stat-label">Host</dt>
				<dd class="stat-value">{parsed.hostname}</dd>
			</figure>
			<figure class="stat-card">
				<dt class="stat-label">CPUs</dt>
				<dd class="stat-value">{parsed.cpus}x</dd>
			</figure>
			<figure class="stat-card">
				<dt class="stat-label">CPU</dt>
				<dd class="stat-value">{parsed.cpuModel}</dd>
			</figure>
			<figure class="stat-card">
				<dt class="stat-label">Memory</dt>
				<dd class="stat-value">{parsed.freeMemory} / {parsed.totalMemory}</dd>
			</figure>
			<figure class="stat-card">
				<dt class="stat-label">Uptime</dt>
				<dd class="stat-value">{parsed.uptime}</dd>
			</figure>
			<figure class="stat-card">
				<dt class="stat-label">Node</dt>
				<dd class="stat-value">{parsed.nodeVersion}</dd>
			</figure>
		</dl>

	{:else if toolType === 'runCommand' && parsed}
		<header class="tool-header">
			<span class="tool-icon">&#x25b6;</span>
			<strong class="tool-label">Terminal</strong>
			<code class="cmd-badge">{parsed.cmd}</code>
			{#if parsed.exitCode === 0}
				<output class="exit-ok">exit 0</output>
			{:else}
				<output class="exit-err">exit {parsed.exitCode}</output>
			{/if}
		</header>
		<samp class="terminal">
			<pre>{parsed.stdout || parsed.stderr || '(no output)'}</pre>
		</samp>

	{:else if toolType === 'readFile' && parsed?.type === 'directory'}
		<header class="tool-header">
			<span class="tool-icon">&#x1f4c1;</span>
			<strong class="tool-label">Directory</strong>
			<code class="cmd-badge">{parsed.path}</code>
		</header>
		<ul class="file-browser">
			{#each parsed.entries as entry (entry.name)}
				<li class="file-entry" class:is-dir={entry.isDir}>
					<span class="file-icon">{entry.isDir ? '\u{1F4C1}' : '\u{1F4C4}'}</span>
					<span>{entry.name}</span>
				</li>
			{/each}
		</ul>

	{:else if toolType === 'readFile' && parsed?.type === 'file'}
		<header class="tool-header">
			<span class="tool-icon">&#x1f4c4;</span>
			<strong class="tool-label">File</strong>
			<code class="cmd-badge">{parsed.path}</code>
			<small class="file-size">{parsed.size} bytes</small>
		</header>
		<figure class="code-viewer">
			<pre><code>{parsed.content}</code></pre>
		</figure>

	{:else if toolType === 'readFile' && parsed?.error}
		<header class="tool-header">
			<span class="tool-icon">&#x26a0;</span>
			<strong class="tool-label">File Error</strong>
		</header>
		<output class="error-badge">{parsed.error}</output>

	{:else if toolType === 'getCurrentTime' && parsed}
		<header class="tool-header">
			<span class="tool-icon">&#x1f552;</span>
			<strong class="tool-label">Current Time</strong>
		</header>
		<time class="clock-card" datetime={parsed.iso}>
			<strong class="clock-local">{parsed.local}</strong>
			<small class="clock-meta">{parsed.timezone} &middot; {parsed.iso}</small>
		</time>

	{:else if toolType === 'getMemory' && parsed}
		<header class="tool-header">
			<span class="tool-icon">&#x1f9e0;</span>
			<strong class="tool-label">Memory</strong>
			<mark class="count-badge">{parsed.count} entries</mark>
		</header>
		{#if parsed.entries.length === 0}
			<p class="empty-state">No memories saved yet.</p>
		{:else}
			<dl class="memory-grid">
				{#each parsed.entries as entry (entry.key)}
					<figure class="memory-card">
						<dt class="memory-key">{entry.key}</dt>
						<dd class="memory-value">{entry.value}</dd>
					</figure>
				{/each}
			</dl>
		{/if}

	{:else if toolType === 'saveMemory' && parsed}
		<header class="tool-header">
			<span class="tool-icon">&#x2714;</span>
			<strong class="tool-label">Memory Saved</strong>
		</header>
		<output class="confirm-badge success">
			Saved <strong>{parsed.key}</strong> = "{parsed.value}"
		</output>

	{:else if toolType === 'deleteMemory' && parsed}
		<header class="tool-header">
			<span class="tool-icon">{parsed.deleted ? '\u{2714}' : '\u{2716}'}</span>
			<strong class="tool-label">Memory Delete</strong>
		</header>
		<output class="confirm-badge" class:success={parsed.deleted} class:failure={!parsed.deleted}>
			{parsed.deleted ? `Deleted "${parsed.key}"` : `Key "${parsed.key}" not found`}
		</output>

	{:else}
		<header class="tool-header">
			<span class="tool-icon">&#x1f527;</span>
			<strong class="tool-label">{toolCall.tool}</strong>
		</header>
		<samp class="terminal">
			<pre>{toolCall.result}</pre>
		</samp>
	{/if}
</article>

<style>
	.tool-result {
		background: #1a1a2e;
		border-radius: 8px;
		padding: 12px;
		margin: 8px 0;
		border: 1px solid #2a2a4a;
	}

	.tool-header {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 8px;
		font-size: 0.85em;
	}

	.tool-icon {
		font-size: 1.1em;
	}

	.tool-label {
		color: #53c5ff;
		font-weight: 600;
		text-transform: uppercase;
		font-size: 0.75em;
		letter-spacing: 0.05em;
	}

	.cmd-badge {
		background: #0a0a0f;
		padding: 2px 8px;
		border-radius: 4px;
		font-size: 0.85em;
		color: #aaa;
	}

	.exit-ok {
		color: #4ade80;
		font-size: 0.75em;
		margin-left: auto;
	}
	.exit-err {
		color: #e94560;
		font-size: 0.75em;
		margin-left: auto;
	}

	/* Stat Grid */
	.stat-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 8px;
	}
	.stat-card {
		background: #0a0a0f;
		border-radius: 6px;
		padding: 8px 10px;
		margin: 0;
	}
	.stat-label {
		font-size: 0.7em;
		color: #888;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		font-weight: normal;
	}
	.stat-value {
		font-size: 0.9em;
		color: #eee;
		margin: 2px 0 0;
	}

	/* Terminal */
	.terminal {
		background: #0a0a0f;
		border-radius: 6px;
		padding: 10px;
		overflow-x: auto;
		display: block;
	}
	.terminal pre {
		margin: 0;
		font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
		font-size: 0.8em;
		color: #ccc;
		white-space: pre-wrap;
		word-break: break-word;
	}

	/* File Browser */
	.file-browser {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		gap: 4px;
		list-style: none;
		padding: 0;
	}
	.file-entry {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 4px 8px;
		border-radius: 4px;
		font-size: 0.85em;
		color: #ccc;
	}
	.file-entry.is-dir {
		color: #53c5ff;
	}

	/* Code Viewer */
	.code-viewer {
		background: #0a0a0f;
		border-radius: 6px;
		padding: 10px;
		overflow-x: auto;
		max-height: 400px;
		overflow-y: auto;
		margin: 0;
	}
	.code-viewer pre {
		margin: 0;
	}
	.code-viewer code {
		font-family: 'SF Mono', 'Fira Code', monospace;
		font-size: 0.8em;
		color: #ccc;
		white-space: pre;
	}

	.file-size {
		color: #888;
		font-size: 0.75em;
		margin-left: auto;
	}

	/* Clock */
	.clock-card {
		background: #0a0a0f;
		border-radius: 6px;
		padding: 12px;
		text-align: center;
		display: block;
	}
	.clock-local {
		font-size: 1.2em;
		color: #eee;
		display: block;
	}
	.clock-meta {
		font-size: 0.75em;
		color: #888;
		margin-top: 4px;
		display: block;
	}

	/* Memory */
	.memory-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: 8px;
	}
	.memory-card {
		background: #0a0a0f;
		border-radius: 6px;
		padding: 8px 10px;
		margin: 0;
	}
	.memory-key {
		font-size: 0.75em;
		color: #53c5ff;
		font-weight: 600;
	}
	.memory-value {
		font-size: 0.85em;
		color: #eee;
		margin: 2px 0 0;
	}

	.count-badge {
		background: #2a2a4a;
		color: #888;
		padding: 1px 6px;
		border-radius: 10px;
		font-size: 0.7em;
	}

	.empty-state {
		color: #666;
		font-size: 0.85em;
		font-style: italic;
		padding: 8px 0;
	}

	/* Confirm badges */
	.confirm-badge {
		padding: 8px 12px;
		border-radius: 6px;
		font-size: 0.85em;
		display: block;
	}
	.confirm-badge.success {
		background: rgba(74, 222, 128, 0.1);
		color: #4ade80;
		border: 1px solid rgba(74, 222, 128, 0.2);
	}
	.confirm-badge.failure {
		background: rgba(233, 69, 96, 0.1);
		color: #e94560;
		border: 1px solid rgba(233, 69, 96, 0.2);
	}

	.error-badge {
		background: rgba(233, 69, 96, 0.1);
		color: #e94560;
		padding: 8px 12px;
		border-radius: 6px;
		font-size: 0.85em;
		border: 1px solid rgba(233, 69, 96, 0.2);
		display: block;
	}
</style>
