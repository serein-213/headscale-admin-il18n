<script lang="ts">
	import PageHeader from '$lib/page/PageHeader.svelte';
	import ExportModal from '$lib/parts/ExportModal.svelte';
	import StatusPill from '$lib/parts/StatusPill.svelte';
	import Page from '$lib/page/Page.svelte';
	import RouteInfo from '$lib/cards/route/RouteInfo.svelte';
	import type { OnlineStatus, Direction } from '$lib/common/types';
	import { getSortedFilteredNodes } from '$lib/common/funcs';
	import { App } from '$lib/States.svelte';
	import { _ } from 'svelte-i18n';

	let showExport = $state(false);
	let sortMethod = $state('name');
	let sortDirection = $state<Direction>('up');
	let filterOnlineStatus = $state<OnlineStatus>('all');
	let filterString = $state('');
	let openId = $state('');

	const nodesSortedFiltered = $derived(
		getSortedFilteredNodes(App.nodes.value, filterString, sortMethod, sortDirection, filterOnlineStatus, true)
	);

	function toggleRow(id: string) {
		openId = openId === id ? '' : id;
	}
</script>

<Page>
	<div class="hs-page">
		<PageHeader
			title={$_('navigation.routes')}
			kicker={$_('nav.inventory')}
			description={$_('routes.subtitle')}
			bind:filterString
		>
			<div class="hs-seg">
				<button type="button" class:is-on={filterOnlineStatus === 'all'} onclick={() => filterOnlineStatus = 'all'}>{$_('common.all')}</button>
				<button type="button" class:is-on={filterOnlineStatus === 'online'} onclick={() => filterOnlineStatus = 'online'}>{$_('common.online')}</button>
				<button type="button" class:is-on={filterOnlineStatus === 'offline'} onclick={() => filterOnlineStatus = 'offline'}>{$_('common.offline')}</button>
			</div>
			<button type="button" class="hs-btn" onclick={() => showExport = true}>{$_('common.export')}</button>
		</PageHeader>

		<div class="hs-table-wrap">
			{#if nodesSortedFiltered.length === 0}
				<div class="hs-empty">{$_('common.notFound')}</div>
			{:else}
				<table class="hs-table">
					<thead>
						<tr>
							<th>{$_('common.node')}</th>
							<th class="hs-num">{$_('routes.advertised')}</th>
							<th class="hs-num">{$_('routes.enabled')}</th>
							<th>{$_('common.status')}</th>
							<th class="hs-row-arrow-col" aria-hidden="true"></th>
						</tr>
					</thead>
					<tbody>
						{#each nodesSortedFiltered as node}
							{@const hasPending = node.availableRoutes.length > node.approvedRoutes.length}
							<tr
								tabindex="0"
								class:is-selected={openId === node.id}
								aria-expanded={openId === node.id}
								onclick={() => toggleRow(node.id)}
								onkeydown={(e) => {
									if (e.key === 'Enter' || e.key === ' ') {
										e.preventDefault();
										toggleRow(node.id);
									}
								}}
							>
								<td>
									<div class="hs-name">
										<span class="hs-dot {node.online ? 'is-on' : 'is-off'}"></span>
										<span>{node.givenName}</span>
										{#if hasPending}
											<span class="hs-badge-warn">+{node.availableRoutes.length - node.approvedRoutes.length}</span>
										{/if}
									</div>
								</td>
								<td class="hs-num hs-mono">{node.availableRoutes.length}</td>
								<td class="hs-num hs-mono">{node.approvedRoutes.length}</td>
								<td>
									<StatusPill
										tone={node.online ? 'ok' : 'bad'}
										label={node.online ? $_('common.online') : $_('common.offline')}
									/>
								</td>
								<td class="hs-row-arrow-col" aria-hidden="true">
									<span class="hs-row-arrow hs-expand-chevron" class:is-open={openId === node.id}>›</span>
								</td>
							</tr>
							{#if openId === node.id}
								<tr>
									<td colspan="5" class="hs-expand-cell">
										<RouteInfo {node} />
									</td>
								</tr>
							{/if}
						{/each}
					</tbody>
				</table>
			{/if}
		</div>
	</div>
	<ExportModal bind:show={showExport} />
</Page>
