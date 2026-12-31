<script lang="ts">
	import type { User } from '$lib/common/types';
	import RawMdiUser from '~icons/mdi/user';
	import { App } from '$lib/States.svelte';

	type OnlineUserIndicatorProps = {
		user: User,
	}

	let {
		user = $bindable(),
	}: OnlineUserIndicatorProps = $props()

	const color = $derived(
		App.nodes.value.some((n) => n.online && n.user.id == user.id)
		? 'hs-text-ok'
		: 'hs-text-bad'
	)
</script>

<RawMdiUser class={color} />
