<script lang="ts">
	import CloseBtn from '$lib/parts/CloseBtn.svelte';
	import { getDrawerStore } from '@skeletonlabs/skeleton';
	import type { Snippet } from 'svelte';

	type DrawerEntryProps = {
		title: string,
		children: Snippet,
	}
	let { title, children }: DrawerEntryProps = $props()

	const DrawerStore = getDrawerStore();
</script>

<div class="hs-page-head" style="padding: 8px 4px 16px;">
	<div class="hs-page-title" style="font-size: 22px;">{title}</div>
	<CloseBtn closeable={DrawerStore} />
</div>
{@render children()}
