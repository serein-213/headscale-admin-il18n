<script lang="ts">
	type StatusTone = 'ok' | 'warn' | 'bad' | 'muted';

	let {
		tone = 'muted',
		label,
		dot = false,
	}: {
		tone?: StatusTone;
		label: string;
		dot?: boolean;
	} = $props();

	const cls = $derived(
		tone === 'ok'
			? 'is-on'
			: tone === 'warn'
				? 'is-warn'
				: tone === 'bad'
					? 'is-off'
					: '',
	);
</script>

<span class="hs-pill {cls}">
	{#if dot}
		<span class="hs-dot {cls}"></span>
	{/if}
	{label}
</span>
