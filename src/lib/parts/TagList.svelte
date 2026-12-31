<script lang="ts">
	let {
		tags = [],
		mobile = false,
	}: {
		tags?: string[];
		mobile?: boolean;
	} = $props();
</script>

{#if tags.length > 0}
	<div class={mobile ? 'hs-mobile-meta hs-node-tags' : 'hs-tags'}>
		{#each tags as tag}
			<span class="hs-tag">{tag.replace('tag:', '')}</span>
		{/each}
	</div>
{:else if !mobile}
	<span class="hs-sub">—</span>
{/if}
