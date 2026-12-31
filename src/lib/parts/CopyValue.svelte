<script lang="ts">
	import { _ } from 'svelte-i18n';

	let {
		value,
		fallback = '—',
		passthroughOnMobile = false,
	}: {
		value: string;
		fallback?: string;
		passthroughOnMobile?: boolean;
	} = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy(event: MouseEvent) {
		if (
			passthroughOnMobile &&
			typeof window !== 'undefined' &&
			window.matchMedia('(max-width: 640px)').matches
		) {
			return;
		}
		event.stopPropagation();
		if (!value) return;
		try {
			await navigator.clipboard.writeText(value);
			copied = true;
			clearTimeout(timer);
			timer = setTimeout(() => { copied = false; }, 1600);
		} catch {
			copied = false;
		}
	}
</script>

{#if value}
	<button
		type="button"
		class="hs-copy-val"
		class:hs-copy-passthrough={passthroughOnMobile}
		class:is-copied={copied}
		onclick={copy}
		title={copied ? $_('common.copySuccess') : $_('cmd.clickToCopy')}
		aria-label={`${$_('cmd.clickToCopy')} ${value}`}
	>
		<span class="hs-mono">{value}</span>
		<span class="hs-copy-glyph" aria-hidden="true">{copied ? '✓' : '⧉'}</span>
	</button>
{:else}
	<span class="hs-sub">{fallback}</span>
{/if}
