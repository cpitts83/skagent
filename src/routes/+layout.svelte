<script lang="ts">
	let { children } = $props();
</script>

<svelte:head>
	<title>SKAgent</title>
	<meta name="description" content="SvelteKit Agent Runtime" />
</svelte:head>

{@render children()}

<style>
	:global(*) {
		margin: 0;
		padding: 0;
		box-sizing: border-box;
	}

	:global(body) {
		background: #0a0a0f;
		color: #eee;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		line-height: 1.5;
	}

	:global(a) {
		color: #53c5ff;
		text-decoration: none;
	}

	:global(a:hover) {
		text-decoration: underline;
	}

	:global(code) {
		font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', 'JetBrains Mono', monospace;
	}

	:global(::-webkit-scrollbar) {
		width: 6px;
		height: 6px;
	}

	:global(::-webkit-scrollbar-track) {
		background: transparent;
	}

	:global(::-webkit-scrollbar-thumb) {
		background: #2a2a4a;
		border-radius: 3px;
	}

	:global(::-webkit-scrollbar-thumb:hover) {
		background: #3a3a5a;
	}
</style>
