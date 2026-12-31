<script lang="ts">
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { _ } from 'svelte-i18n';
	import Page from '$lib/page/Page.svelte';
	import NodeInfo from '$lib/cards/node/NodeInfo.svelte';
	import type { Node } from '$lib/common/types';
	import { getNode } from '$lib/common/api';
	import { dateToStr } from '$lib/common/funcs';
	import { App } from '$lib/States.svelte';

	let node = $state<Node | null>(null);
	let loading = $state(false);
	let notFound = $state(false);
	const nodeId = $derived(page.params.id ?? '');

	async function loadNode() {
		if (!nodeId) return;
		loading = true;
		notFound = false;
		try {
			const local = App.nodes.value.find((n) => n.id === nodeId);
			if (local) node = local;
			const fetched = await getNode(nodeId);
			node = fetched;
			App.updateValue(App.nodes, fetched);
		} catch {
			notFound = true;
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (nodeId) loadNode();
	});
</script>

<Page>
	<div class="hs-page">
		<a class="hs-btn hs-btn-quiet" href={`${base}/nodes`}>{$_('common.backToNodes')}</a>

		{#if loading && !node}
			<div class="hs-empty">{$_('common.loading')}</div>
		{:else if notFound}
			<div class="hs-empty">{$_('common.notFound')}</div>
		{:else if node}
			<div class="hs-page-head">
				<div>
					<div class="hs-page-kicker">{$_('navigation.nodes')}</div>
					<div class="hs-page-title">{node.givenName}</div>
					<p class="hs-page-desc">{node.name} · {node.user.name}</p>
				</div>
				<span class="hs-pill {node.online ? 'is-on' : 'is-off'}">
					{node.online ? $_('common.online') : $_('common.offline')}
				</span>
			</div>

			<div class="hs-detail">
				<section class="hs-panel">
					<div class="hs-panel-head">
						<div class="hs-panel-title">{$_('nodes.info')}</div>
					</div>
					<div style="padding: 8px 8px 16px;">
						<NodeInfo {node} loading={loading} />
					</div>
				</section>
				<section class="hs-panel">
					<div class="hs-panel-head">
						<div class="hs-panel-title">{$_('common.status')}</div>
					</div>
					<dl class="hs-kv">
						<dt>{$_('common.addresses')}</dt>
						<dd class="hs-mono">{node.ipAddresses.join(', ') || '—'}</dd>
						<dt>{$_('common.tags')}</dt>
						<dd>{node.tags.length ? node.tags.map((tag) => tag.replace('tag:', '')).join(', ') : '—'}</dd>
						<dt>{$_('common.lastSeen')}</dt>
						<dd>{node.online ? $_('cards.onlineNow') : (node.lastSeen ? dateToStr(node.lastSeen) : '—')}</dd>
						<dt>{$_('common.routes')}</dt>
						<dd>{node.approvedRoutes.length} / {node.availableRoutes.length}</dd>
					</dl>
				</section>
			</div>
		{/if}
	</div>
</Page>
