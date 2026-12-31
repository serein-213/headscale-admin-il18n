<script lang="ts">
	import { onMount } from 'svelte';
	import Page from '$lib/page/Page.svelte';
	import PageHeader from '$lib/page/PageHeader.svelte';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { dateToStr, isExpired, primaryIpv4 } from '$lib/common/funcs';
	import { getHealth } from '$lib/common/api';
	import type { HealthStatus } from '$lib/common/types';
	import { App } from '$lib/States.svelte';
	import { _ } from 'svelte-i18n';
	import StatusPill from '$lib/parts/StatusPill.svelte';
	import TagList from '$lib/parts/TagList.svelte';
	import CopyValue from '$lib/parts/CopyValue.svelte';

	const onlineNodes = $derived(App.nodes.value.filter((n) => n.online).length);
	const offlineNodes = $derived(App.nodes.value.filter((n) => !n.online).length);
	const totalRoutes = $derived(
		App.nodes.value.reduce((acc, node) => acc + (node.availableRoutes ? node.availableRoutes.length : 0), 0),
	);
	const enabledRoutes = $derived(
		App.nodes.value.reduce((acc, node) => acc + (node.approvedRoutes ? node.approvedRoutes.length : 0), 0),
	);
	const validKeys = $derived(
		App.preAuthKeys.value.filter((pak) => !isExpired(pak.expiration) && !(pak.used && !pak.reusable)).length,
	);
	const recentNodes = $derived(
		[...App.nodes.value].sort((a, b) => Number(b.online) - Number(a.online) || a.givenName.localeCompare(b.givenName)),
	);
	const attentionNodes = $derived(App.nodes.value.filter((node) => !node.online).slice(0, 4));
	const pendingApprovalCount = $derived(App.nodes.value.filter((node) => node.approved === false).length);
	const onlineRate = $derived(App.nodes.value.length ? Math.round((onlineNodes / App.nodes.value.length) * 100) : 0);

	let healthStatus = $state<HealthStatus>({
		databaseConnectivity: false,
		lastChecked: new Date(),
	});
	let refreshing = $state(false);
	let autoRefreshEnabled = $state(true);

	async function checkHealth() {
		try {
			const health = await getHealth();
			healthStatus = { databaseConnectivity: health.databaseConnectivity, lastChecked: new Date() };
		} catch {
			healthStatus = { databaseConnectivity: false, lastChecked: new Date() };
		}
	}

	async function refreshAll() {
		refreshing = true;
		try {
			await Promise.all([checkHealth(), App.populateAll(() => {}, false)]);
		} finally {
			refreshing = false;
		}
	}

	onMount(() => {
		refreshAll();
	});

	$effect(() => {
		if (!autoRefreshEnabled) return;
		const timer = setInterval(refreshAll, 30000);
		return () => clearInterval(timer);
	});
</script>

<Page>
	<div class="hs-page">
		<PageHeader
			title={$_('navigation.home')}
			kicker={$_('nav.overview')}
			description={$_('home.subtitle')}
		>
			{#snippet actions()}
				<button type="button" class="hs-btn" onclick={refreshAll} disabled={refreshing}>
					{refreshing ? $_('status.refreshing') : $_('status.refresh')}
				</button>
			{/snippet}
		</PageHeader>

		<div class="hs-status-line">
			<div class="hs-name">
				<span class="hs-dot {healthStatus.databaseConnectivity ? 'is-on' : 'is-off'}"></span>
				<span>{$_('status.healthCheck')}</span>
				<StatusPill tone={healthStatus.databaseConnectivity ? 'ok' : 'bad'} label={healthStatus.databaseConnectivity ? $_('status.healthy') : $_('status.unhealthy')} />
			</div>
			<div class="hs-toolbar">
				<span class="hs-mono hs-sub">{dateToStr(healthStatus.lastChecked)}</span>
				<label class="hs-sub hs-inline-check">
					<input type="checkbox" bind:checked={autoRefreshEnabled} />
					{$_('status.autoRefresh')}
				</label>
			</div>
		</div>

		<div class="hs-metric-row">
			<a class="hs-metric" href="{base}/users">
				<div class="hs-metric-label">{$_('home.totalUsers')}</div>
				<div class="hs-metric-value">{App.users.value.length}</div>
			</a>
			<a class="hs-metric" href="{base}/nodes">
				<div class="hs-metric-label">{$_('home.totalNodes')}</div>
				<div class="hs-metric-value">{App.nodes.value.length}</div>
				<div class="hs-ratio-track" aria-hidden="true">
					<div class="hs-ratio-fill" class:is-warn={onlineRate < 70} style="width: {onlineRate}%;"></div>
				</div>
				<div class="hs-metric-sub">{$_('home.onlineRate')} {onlineRate}% · {onlineNodes}/{App.nodes.value.length}{#if pendingApprovalCount > 0} &nbsp;·&nbsp; {pendingApprovalCount} {$_('home.pendingBadge')}{/if}</div>
			</a>
			<a class="hs-metric" href="{base}/routes">
				<div class="hs-metric-label">{$_('home.totalRoutes')}</div>
				<div class="hs-metric-value">{totalRoutes}</div>
				<div class="hs-metric-sub">{enabledRoutes} {$_('status.enabledRoutes')}</div>
			</a>
			<a class="hs-metric" href="{base}/users">
				<div class="hs-metric-label">{$_('home.validPreAuthKeys')}</div>
				<div class="hs-metric-value">{validKeys}</div>
			</a>
		</div>

		<div class="hs-home-grid">
			<section class="hs-panel">
				<div class="hs-panel-head">
					<div class="hs-panel-title">{$_('home.recentNodes')}</div>
					<a href="{base}/nodes" class="hs-sub">{$_('home.viewAll')}</a>
				</div>
				<div class="hs-table-scroll">
				<table class="hs-table">
					<thead>
						<tr>
							<th>{$_('common.name')}</th>
							<th class="hs-col-sm">{$_('common.owner')}</th>
							<th>{$_('common.addresses')}</th>
							<th class="hs-col-wide">{$_('common.tags')}</th>
							<th>{$_('common.status')}</th>
						</tr>
					</thead>
					<tbody>
						{#each recentNodes as node}
							<tr tabindex="0" onclick={() => goto(`${base}/nodes/${node.id}`)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goto(`${base}/nodes/${node.id}`); } }}>
								<td>
									<a class="hs-name" href="{base}/nodes/{node.id}" onclick={(e) => e.stopPropagation()}>
										<span class="hs-dot {node.online ? 'is-on' : 'is-off'}"></span>
										{node.givenName}
									</a>
									<TagList tags={node.tags} mobile />
								</td>
								<td class="hs-col-sm">{node.user.name}</td>
								<td><CopyValue value={primaryIpv4(node.ipAddresses)} passthroughOnMobile /></td>
								<td class="hs-col-wide">
									<TagList tags={node.tags} />
								</td>
								<td>
									<StatusPill tone={node.online ? 'ok' : 'bad'} label={node.online ? $_('common.online') : $_('common.offline')} />
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
				</div>
			</section>

			<div class="hs-home-side">
				<section class="hs-panel">
					<div class="hs-panel-head">
						<div class="hs-panel-title">{$_('home.attention')}</div>
					</div>
					{#if attentionNodes.length === 0}
						<div class="hs-empty">{$_('home.attentionEmpty')}</div>
					{:else}
						<table class="hs-table">
							<tbody>
								{#each attentionNodes as node}
									<tr tabindex="0" onclick={() => goto(`${base}/nodes/${node.id}`)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goto(`${base}/nodes/${node.id}`); } }}>
										<td>
											<a class="hs-name" href="{base}/nodes/{node.id}" onclick={(e) => e.stopPropagation()}>
												<span class="hs-dot is-off"></span>
												{node.givenName}
											</a>
											<div class="hs-sub">{node.lastSeen ? dateToStr(node.lastSeen) : '—'}</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					{/if}
				</section>

				<section class="hs-panel">
					<div class="hs-panel-head">
						<div class="hs-panel-title">{$_('navigation.users')}</div>
						<a href="{base}/users" class="hs-sub">{$_('home.viewAll')}</a>
					</div>
					<table class="hs-table">
						<thead>
							<tr>
								<th>{$_('common.user')}</th>
								<th class="hs-num">{$_('users.nodes')}</th>
							</tr>
						</thead>
						<tbody>
							{#each App.users.value as user}
								<tr tabindex="0" onclick={() => goto(`${base}/users`)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goto(`${base}/users`); } }}>
									<td>
										<div class="hs-name">{user.displayName || user.name}</div>
										<div class="hs-sub">{user.email || user.name}</div>
									</td>
									<td class="hs-num hs-mono">{App.nodes.value.filter((n) => n.user.id === user.id).length}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</section>
			</div>
		</div>
	</div>
</Page>
