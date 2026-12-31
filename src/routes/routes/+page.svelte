<script lang="ts">
	import PageHeader from '$lib/page/PageHeader.svelte';
	import ExportModal from '$lib/parts/ExportModal.svelte';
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
							<th>{$_('routes.advertised')}</th>
							<th>{$_('routes.enabled')}</th>
							<th>{$_('common.status')}</th>
						</tr>
					</thead>
					<tbody>
						{#each nodesSortedFiltered as node}
							<tr class:is-selected={openId === node.id} onclick={() => openId = openId === node.id ? '' : node.id}>
								<td>
									<div class="hs-name">
										<span class="hs-dot {node.online ? 'is-on' : 'is-off'}"></span>
										{node.givenName}
									</div>
								</td>
								<td>{node.availableRoutes.length}</td>
								<td>{node.approvedRoutes.length}</td>
								<td>
									<span class="hs-pill {node.online ? 'is-on' : 'is-off'}">
										{node.online ? $_('common.online') : $_('common.offline')}
									</span>
								</td>
							</tr>
							{#if openId === node.id}
								<tr>
									<td colspan="4" style="height: auto; padding: 12px 14px 16px;">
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
