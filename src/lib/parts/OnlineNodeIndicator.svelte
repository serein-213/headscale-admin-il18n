<script lang="ts">
	import type { Node } from '$lib/common/types';
	import RawMdiBroadcast from '~icons/mdi/broadcast';

	type OnlineNodeIndicatorProps = {
		node: Node
	}
	let {
		node = $bindable(),
	}: OnlineNodeIndicatorProps = $props()

	const color = $derived(
		node.online
		? 'hs-text-ok'
		: 'hs-text-bad'
	);
</script>

<RawMdiBroadcast class={color} />
