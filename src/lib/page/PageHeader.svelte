<script lang="ts">
	import { slide } from 'svelte/transition';
	import type { Snippet } from 'svelte';
	import { _ } from 'svelte-i18n';

	type PageHeaderProps = {
		filterString?: string,
		title: string,
		kicker?: string,
		description?: string,
		show?: boolean,
		buttonText?: string,
		button?: Snippet,
		children?: Snippet,
		actions?: Snippet,
	}

	let {
		filterString = $bindable(undefined),
		title,
		kicker = '',
		description = '',
		show = $bindable(false),
		buttonText = $_('common.create'),
		button,
		children,
		actions,
	}: PageHeaderProps = $props()
</script>

<div class="hs-page-head">
	<div>
		{#if kicker}
			<div class="hs-page-kicker">{kicker}</div>
		{/if}
		<div class="hs-page-title">{title}</div>
		{#if description}
			<p class="hs-page-desc">{description}</p>
		{/if}
	</div>
	<div class="hs-toolbar">
		{#if actions}
			{@render actions()}
		{/if}
		{#if button !== undefined && buttonText !== ''}
			<button type="button" class="hs-btn hs-btn-primary" onclick={() => (show = !show)}>
				{buttonText}
			</button>
		{/if}
	</div>
</div>

{#if filterString !== undefined || children}
	<div class="hs-toolbar">
		{#if filterString !== undefined}
			<div class="hs-search">
				<input
					id="page-header-search"
					type="text"
					bind:value={filterString}
					placeholder={$_('common.search')}
				/>
			</div>
		{/if}
		{@render children?.()}
	</div>
{/if}

{#if button !== undefined && show}
	<div transition:slide class="hs-section">
		{@render button()}
	</div>
{/if}
