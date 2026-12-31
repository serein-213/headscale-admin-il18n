<script lang="ts">
	import { slide } from 'svelte/transition';
	import { type Snippet } from 'svelte';

	type DeployCheckTypes = {
		name: string,
		help?: string,
		checked: boolean,
		children?: Snippet,
	}

	let { name, help, checked = $bindable(), children = undefined }: DeployCheckTypes = $props()
	const uniqueId = Math.random().toString(36).substring(2, 9);
</script>

<div class="hs-check">
	<label for={"checkbox-" + uniqueId}>
		<input id={"checkbox-" + uniqueId} type="checkbox" bind:checked />
		<span>
			<strong>{name}</strong>
			{#if help}<span>{help}</span>{/if}
		</span>
	</label>
	{#if children != undefined && checked}
		<div transition:slide>
			{@render children()}
		</div>
	{/if}
</div>
