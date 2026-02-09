<script lang="ts">
	let { thoughts }: { thoughts: string[] } = $props();
	let open = $state(false);
</script>

{#if thoughts.length > 0}
	<details class="thoughts-container" bind:open>
		<summary class="thoughts-toggle">
			<span class="thoughts-label">Agent reasoning</span>
			<mark class="step-count">{thoughts.length} step{thoughts.length !== 1 ? 's' : ''}</mark>
		</summary>
		<ol class="thoughts-body">
			{#each thoughts as thought, i (i)}
				<li class="thought-step">
					<p class="step-content">{thought}</p>
				</li>
			{/each}
		</ol>
	</details>
{/if}

<style>
	.thoughts-container {
		margin: 6px 0;
	}

	.thoughts-toggle {
		display: flex;
		align-items: center;
		gap: 6px;
		border: 1px solid #2a2a4a;
		border-radius: 6px;
		padding: 6px 10px;
		color: #888;
		cursor: pointer;
		font-size: 0.8em;
		width: 100%;
		transition: background 0.15s;
		list-style: none;
	}

	.thoughts-toggle::-webkit-details-marker {
		display: none;
	}

	.thoughts-toggle::before {
		content: '\25B6';
		font-size: 0.7em;
		transition: transform 0.2s;
	}

	.thoughts-container[open] .thoughts-toggle::before {
		transform: rotate(90deg);
	}

	.thoughts-toggle:hover {
		background: #1a1a2e;
	}

	.thoughts-label {
		color: #aaa;
	}

	.step-count {
		margin-left: auto;
		background: #2a2a4a;
		color: #888;
		padding: 1px 6px;
		border-radius: 10px;
		font-size: 0.85em;
	}

	.thoughts-body {
		border-left: 2px solid #2a2a4a;
		margin-left: 12px;
		margin-top: 6px;
		padding-left: 12px;
		list-style: none;
	}

	.thought-step {
		margin-bottom: 8px;
		counter-increment: step;
	}

	.thought-step::before {
		content: 'Step ' counter(step);
		display: block;
		font-size: 0.7em;
		color: #53c5ff;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin-bottom: 2px;
	}

	.step-content {
		font-size: 0.85em;
		color: #ccc;
		line-height: 1.4;
		white-space: pre-wrap;
		margin: 0;
	}
</style>
