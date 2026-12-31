<script lang="ts">
	import UserListPreAuthKey from '$lib/cards/user/UserListPreAuthKey.svelte';
	import UserCreate from '$lib/cards/user/UserCreate.svelte';
	import PageHeader from '$lib/page/PageHeader.svelte';
	import ExportModal from '$lib/parts/ExportModal.svelte';
	import StatusPill from '$lib/parts/StatusPill.svelte';
	import Page from '$lib/page/Page.svelte';
	import type { Direction, OnlineStatus } from '$lib/common/types';
	import { getUserDisplay } from '$lib/common/types';
	import { App } from '$lib/States.svelte';
	import { dateToStr, getSortedFilteredUsers, openDrawer } from '$lib/common/funcs';
	import { getDrawerStore } from '@skeletonlabs/skeleton';
	import { _ } from 'svelte-i18n';

	let showCreate = $state(false);
	let showExport = $state(false);
	let sortMethod = $state('name');
	let sortDirection = $state<Direction>('up');
	let filterOnlineStatus = $state<OnlineStatus>('all');
	let filterString = $state('');
	const drawerStore = getDrawerStore();

	const usersSortedFiltered = $derived(
		getSortedFilteredUsers(App.users.value, filterString, sortMethod, sortDirection, filterOnlineStatus)
	);
	const tagPreAuthKeys = $derived(App.preAuthKeys.value.filter((k) => k.user.id === 'tags'));

	function toggle(method: string) {
		if (method !== sortMethod) {
			sortMethod = method;
			sortDirection = 'up';
		} else {
			sortDirection = sortDirection === 'up' ? 'down' : 'up';
		}
	}

	function nodeCount(userId: string) {
		return App.nodes.value.filter((node) => node.user.id === userId).length;
	}

	function onlineCount(userId: string) {
		return App.nodes.value.filter((node) => node.user.id === userId && node.online).length;
	}
</script>

<Page>
	<div class="hs-page">
		<PageHeader
			title={$_('navigation.users')}
			kicker={$_('nav.inventory')}
			description={$_('users.subtitle')}
			bind:show={showCreate}
			bind:filterString
			buttonText={$_('common.createUser')}
		>
			{#snippet button()}
				<UserCreate bind:show={showCreate} />
			{/snippet}
			<div class="hs-seg">
				<button type="button" class:is-on={filterOnlineStatus === 'all'} onclick={() => filterOnlineStatus = 'all'}>{$_('common.all')}</button>
				<button type="button" class:is-on={filterOnlineStatus === 'online'} onclick={() => filterOnlineStatus = 'online'}>{$_('common.online')}</button>
				<button type="button" class:is-on={filterOnlineStatus === 'offline'} onclick={() => filterOnlineStatus = 'offline'}>{$_('common.offline')}</button>
			</div>
			<button type="button" class="hs-btn" onclick={() => showExport = true}>{$_('common.export')}</button>
		</PageHeader>

		<div class="hs-table-wrap">
			{#if usersSortedFiltered.length === 0}
				<div class="hs-empty">{$_('common.notFound')}</div>
			{:else}
				<table class="hs-table">
					<thead>
						<tr>
							<th aria-sort={sortMethod === 'name' ? (sortDirection === 'up' ? 'ascending' : 'descending') : 'none'}>
								<button type="button" class:is-sorted={sortMethod === 'name'} onclick={() => toggle('name')}>
									{$_('common.name')}
									<span class="hs-sort-mark">{sortMethod === 'name' ? (sortDirection === 'up' ? '▲' : '▼') : '↕'}</span>
								</button>
							</th>
							<th class="hs-col-wide">{$_('users.email')}</th>
							<th class="hs-num">{$_('users.nodes')}</th>
							<th class="hs-col-wide" aria-sort={sortMethod === 'id' ? (sortDirection === 'up' ? 'ascending' : 'descending') : 'none'}>
								<button type="button" class:is-sorted={sortMethod === 'id'} onclick={() => toggle('id')}>
									{$_('common.createdAt')}
									<span class="hs-sort-mark">{sortMethod === 'id' ? (sortDirection === 'up' ? '▲' : '▼') : '↕'}</span>
								</button>
							</th>
							<th>{$_('common.status')}</th>
							<th class="hs-row-arrow-col" aria-hidden="true"></th>
						</tr>
					</thead>
					<tbody>
						{#each usersSortedFiltered as user}
							<tr
								tabindex="0"
								onclick={() => openDrawer(drawerStore, 'userDrawer-' + user.id, user)}
								onkeydown={(e) => {
									if (e.key === 'Enter' || e.key === ' ') {
										e.preventDefault();
										openDrawer(drawerStore, 'userDrawer-' + user.id, user);
									}
								}}
							>
								<td>
									<div class="hs-name">{getUserDisplay(user)}</div>
									<div class="hs-sub">#{user.id}{#if user.email} <span class="hs-mobile-meta">· {user.email}</span>{/if}</div>
								</td>
								<td class="hs-col-wide">{user.email || '—'}</td>
								<td class="hs-num hs-mono">{onlineCount(user.id)}/{nodeCount(user.id)}</td>
								<td class="hs-col-wide hs-mono">{dateToStr(user.createdAt)}</td>
								<td>
									<StatusPill
										tone={onlineCount(user.id) > 0 ? 'ok' : 'bad'}
										label={onlineCount(user.id) > 0 ? $_('common.online') : $_('common.offline')}
									/>
								</td>
								<td class="hs-row-arrow-col" aria-hidden="true">
									<span class="hs-row-arrow">›</span>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</div>

		{#if tagPreAuthKeys.length > 0}
			<section class="hs-section">
				<h2>{$_('users.preAuthKeys')} · {$_('common.tags')}</h2>
				<div class="grid gap-3">
					{#each tagPreAuthKeys as key (key.id)}
						<div class="hs-tag-key-row">
							<span class="hs-tag">{key.user.name}</span>
							<UserListPreAuthKey preAuthKey={key} />
						</div>
					{/each}
				</div>
			</section>
		{/if}
	</div>
	<ExportModal bind:show={showExport} />
</Page>
