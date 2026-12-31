<script lang="ts">
	import PageHeader from '$lib/page/PageHeader.svelte';
	import NodeCreate from '$lib/cards/node/NodeCreate.svelte';
	import ExportModal from '$lib/parts/ExportModal.svelte';
	import BatchOperationsBar from '$lib/parts/BatchOperationsBar.svelte';
	import Page from '$lib/page/Page.svelte';
	import type { OnlineStatus, Direction } from '$lib/common/types';
	import { dateToStr, getSortedFilteredNodes, isOutdatedClientVersion, openDrawer, primaryIpv4, shortClientVersion } from '$lib/common/funcs';
	import { App } from '$lib/States.svelte';
	import { getDrawerStore } from '@skeletonlabs/skeleton';
	import { base } from '$app/paths';
	import { _ } from 'svelte-i18n';
	import StatusPill from '$lib/parts/StatusPill.svelte';
	import TagList from '$lib/parts/TagList.svelte';
	import CopyValue from '$lib/parts/CopyValue.svelte';
	import { apiPut } from '$lib/common/api/base';
	import { toastSuccess, toastError } from '$lib/common/funcs';
	import type { Node } from '$lib/common/types';
	import { getToastStore } from '@skeletonlabs/skeleton';

	let showCreate = $state(false);
	let showExport = $state(false);
	let batchMode = $state(false);
	let selectedNodeIds = $state<Set<string>>(new Set());
	let sortMethod = $state('name');
	let sortDirection = $state<Direction>('up');
	let filterOnlineStatus = $state<OnlineStatus>('all');
	let filterString = $state('');
	let filterTags = $state<string[]>([]);
	const drawerStore = getDrawerStore();
	const toastStore = getToastStore();
	let approvingId = $state<string | null>(null);

	async function quickApprove(event: MouseEvent, node: Node) {
		event.stopPropagation();
		if (approvingId) return;
		approvingId = node.id;
		try {
			const res = await apiPut<{ node: Node }>('/api/v1/node/' + node.id + '/approval', { approved: true });
			node.approved = res.node.approved;
			toastSuccess($_('cards.approved') + ' · ' + node.givenName, toastStore);
		} catch (e) {
			toastError($_('cards.approve'), toastStore, e instanceof Error ? e : undefined);
		} finally {
			approvingId = null;
		}
	}

	const allTags = $derived.by(() => {
		const tags = new Set<string>();
		for (const node of App.nodes.value) {
			for (const tag of node.tags) tags.add(tag);
		}
		return Array.from(tags).sort();
	});

	const nodesSortedFiltered = $derived.by(() => {
		let filtered = getSortedFilteredNodes(App.nodes.value, filterString, sortMethod, sortDirection, filterOnlineStatus);
		if (filterTags.length > 0) {
			filtered = filtered.filter((node) => filterTags.every((ft) => node.tags.includes(ft)));
		}
		return filtered;
	});

	function toggle(method: string) {
		if (method !== sortMethod) {
			sortMethod = method;
			sortDirection = 'up';
		} else {
			sortDirection = sortDirection === 'up' ? 'down' : 'up';
		}
	}

	function toggleTag(tag: string) {
		filterTags = filterTags.includes(tag) ? filterTags.filter((t) => t !== tag) : [...filterTags, tag];
	}

	function toggleNodeSelection(nodeId: string) {
		const next = new Set(selectedNodeIds);
		if (next.has(nodeId)) next.delete(nodeId);
		else next.add(nodeId);
		selectedNodeIds = next;
	}


</script>

<Page>
	<div class="hs-page">
		<PageHeader
			title={$_('navigation.nodes')}
			kicker={$_('nav.inventory')}
			description={$_('nodes.subtitle')}
			bind:show={showCreate}
			bind:filterString
			buttonText={$_('common.createNode')}
		>
			{#snippet button()}
				<NodeCreate bind:show={showCreate} />
			{/snippet}
			<div class="hs-seg">
				<button type="button" class:is-on={filterOnlineStatus === 'all'} onclick={() => filterOnlineStatus = 'all'}>{$_('common.all')}</button>
				<button type="button" class:is-on={filterOnlineStatus === 'online'} onclick={() => filterOnlineStatus = 'online'}>{$_('common.online')}</button>
				<button type="button" class:is-on={filterOnlineStatus === 'offline'} onclick={() => filterOnlineStatus = 'offline'}>{$_('common.offline')}</button>
			</div>
			<button type="button" class="hs-btn" onclick={() => showExport = true}>{$_('common.export')}</button>
			<button type="button" class="hs-btn" class:hs-btn-primary={batchMode} onclick={() => { batchMode = !batchMode; if (!batchMode) selectedNodeIds = new Set(); }}>
				{$_('common.batchOperations')}
			</button>
		</PageHeader>

		{#if allTags.length > 0}
			<div class="hs-toolbar">
				{#each allTags as tag}
					<button type="button" class="hs-chip" class:is-on={filterTags.includes(tag)} onclick={() => toggleTag(tag)}>
						{tag.replace('tag:', '')}
					</button>
				{/each}
			</div>
		{/if}

		<div class="hs-table-wrap">
			{#if nodesSortedFiltered.length === 0}
				<div class="hs-empty">{$_('common.notFound')}</div>
			{:else}
				<table class="hs-table">
					<thead>
						<tr>
							{#if batchMode}<th></th>{/if}
							<th aria-sort={sortMethod === 'name' ? (sortDirection === 'up' ? 'ascending' : 'descending') : 'none'}>
								<button type="button" class:is-sorted={sortMethod === 'name'} onclick={() => toggle('name')}>
									{$_('common.name')}
									<span class="hs-sort-mark">{sortMethod === 'name' ? (sortDirection === 'up' ? '▲' : '▼') : '↕'}</span>
								</button>
							</th>
							<th class="hs-col-sm">{$_('common.owner')}</th>
							<th>{$_('common.addresses')}</th>
							<th class="hs-col-wide">{$_('common.tags')}</th>
							<th class="hs-col-wide" aria-sort={sortMethod === 'lastSeen' ? (sortDirection === 'up' ? 'ascending' : 'descending') : 'none'}>
								<button type="button" class:is-sorted={sortMethod === 'lastSeen'} onclick={() => toggle('lastSeen')}>
									{$_('common.lastSeen')}
									<span class="hs-sort-mark">{sortMethod === 'lastSeen' ? (sortDirection === 'up' ? '▲' : '▼') : '↕'}</span>
								</button>
							</th>
							<th>{$_('common.status')}</th>
							<th class="hs-row-arrow-col" aria-hidden="true"></th>
						</tr>
					</thead>
					<tbody>
						{#each nodesSortedFiltered as node}
							<tr
								class:is-selected={selectedNodeIds.has(node.id)}
								tabindex="0"
								onclick={() => batchMode ? toggleNodeSelection(node.id) : openDrawer(drawerStore, 'nodeDrawer-' + node.id, node)}
								onkeydown={(event) => {
									if (event.key === 'Enter' || event.key === ' ') {
										event.preventDefault();
										batchMode ? toggleNodeSelection(node.id) : openDrawer(drawerStore, 'nodeDrawer-' + node.id, node);
									}
								}}
							>
								{#if batchMode}
									<td onclick={(event) => event.stopPropagation()}>
										<input type="checkbox" checked={selectedNodeIds.has(node.id)} onchange={() => toggleNodeSelection(node.id)} />
									</td>
								{/if}
								<td>
									<div class="hs-name">
										<span class="hs-dot {node.online ? 'is-on' : 'is-off'}"></span>
										<a href="{base}/nodes/{node.id}" onclick={(event) => event.stopPropagation()}>{node.givenName}</a>
									</div>
									<div class="hs-sub hs-node-meta">
										<span class="hs-meta-line">
											<span class="hs-nowrap">#{node.id}</span>
											<span class="hs-mobile-meta hs-nowrap">{node.user.name}</span>
											{#if node.os || node.clientVersion}<span class="hs-nowrap" title={node.clientVersion || ''}>{node.os || ''} {shortClientVersion(node.clientVersion)}</span>{/if}
										</span>
										{#if isOutdatedClientVersion(node.clientVersion)}
											<span class="hs-badge-warn">{$_('cards.clientOutdated')}</span>
										{/if}
										{#if node.approved === false}
											<span class="hs-approval-group">
												<StatusPill tone="warn" dot label={$_('cards.pendingApproval')} />
												<button type="button" class="hs-inline-approve" disabled={approvingId === node.id} onclick={(e) => quickApprove(e, node)}>{approvingId === node.id ? '…' : $_('cards.approve')}</button>
											</span>
										{/if}
										<TagList tags={node.tags} mobile />
										{#if !node.online && node.lastSeen}
											<span class="hs-mobile-meta hs-nowrap hs-mono">{dateToStr(node.lastSeen)}</span>
										{/if}
									</div>
								</td>
								<td class="hs-col-sm">{node.user.name}</td>
								<td><CopyValue value={primaryIpv4(node.ipAddresses)} passthroughOnMobile /></td>
								<td class="hs-col-wide">
									<TagList tags={node.tags} />
								</td>
								<td class="hs-col-wide hs-mono">{node.online ? $_('cards.onlineNow') : (node.lastSeen ? dateToStr(node.lastSeen) : '—')}</td>
								<td>
									<span class="hs-pill {node.online ? 'is-on' : 'is-off'}">
										{node.online ? $_('common.online') : $_('common.offline')}
									</span>
								</td>
								<td class="hs-row-arrow-col" aria-hidden="true">
									{#if !batchMode}<span class="hs-row-arrow">›</span>{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</div>
	</div>

	<BatchOperationsBar
		selectedNodes={selectedNodeIds}
		allNodes={App.nodes.value}
		onClearSelection={() => selectedNodeIds = new Set()}
	/>
	<ExportModal bind:show={showExport} />
</Page>
