<script lang="ts">
	import { App } from '$lib/States.svelte';
	import { apiPut } from '$lib/common/api/base';
	import { triggerNodeClientUpdate } from '$lib/common/api';
	import { getToastStore } from '@skeletonlabs/skeleton';
	import { isOutdatedClientVersion, shortClientVersion, toastError, toastSuccess } from '$lib/common/funcs';
	import { _ } from 'svelte-i18n';
	import type { Node } from '$lib/common/types';
	import CardListContainer from '../CardListContainer.svelte';
	import CardSeparator from '../CardSeparator.svelte';
	import ItemCreatedAt from '../common/ItemCreatedAt.svelte';
	import ItemListName from '../common/ItemListName.svelte';
	import NodeHostname from './NodeHostname.svelte';
	import NodeAddresses from './NodeAddresses.svelte';
	import NodeRoutes from './NodeRoutes.svelte';
	import NodeTags from './NodeTags.svelte';
	import NodeRegistrationMethod from './NodeRegistrationMethod.svelte';
	import NodeExpiresAt from './NodeExpiresAt.svelte';
	import ItemDelete from '../common/ItemDelete.svelte';
	import NodeOwner from './NodeOwner.svelte';
	import NodeLastSeen from './NodeLastSeen.svelte';

	type NodeInfoProps = {
		node: Node,
		loading?: boolean,
	}

	let { node, loading = $bindable(false)}: NodeInfoProps = $props()

	const toastStore = getToastStore();
	let pending = $state(false);
	let updating = $state(false);
	async function updateClient() {
		if (updating) return;
		updating = true;
		try {
			await triggerNodeClientUpdate(node.id);
			toastSuccess($_('cards.clientUpdateQueued') + ' · ' + node.givenName, toastStore);
		} catch (e) {
			toastError($_('cards.updateClient'), toastStore, e instanceof Error ? e : undefined);
		} finally {
			updating = false;
		}
	}
	let error = $state('');
	async function approve() {
		const target = node;
		if (!confirm($_('cards.confirmApproval') + ' ' + target.givenName + ' (' + target.name + ')')) return;
		pending = true;
		error = '';
		try {
			const result = await apiPut<{node: Node}>('/api/v1/node/' + target.id + '/approval', {approved: true});
			target.approved = result.node.approved;
			App.updateValue(App.nodes, result.node);
		} catch (e) {
			error = String(e);
		} finally { pending = false; }
	}
</script>

<CardListContainer>
	{#if node.approved !== undefined}
		<div class="flex flex-wrap items-center justify-between gap-2 py-3">
			<span class="flex flex-wrap items-center gap-2">
				<span>{node.os || '—'} · <span class="hs-mono" title={node.clientVersion || ''}>{shortClientVersion(node.clientVersion) || '—'}</span></span>
				{#if isOutdatedClientVersion(node.clientVersion)}
					<span class="hs-badge-warn">{$_('cards.clientOutdated')}</span>
				{/if}
			</span>
			{#if node.approved}
				<div class="flex items-center gap-2">
					<span class="hs-tag">{$_('cards.approved')}</span>
					<button type="button" class="hs-btn" disabled={updating || loading} onclick={updateClient}>{updating ? '…' : $_('cards.updateClient')}</button>
				</div>
			{:else}
				<button type="button" class="hs-btn hs-btn-primary" disabled={pending || loading} onclick={approve}>{$_('cards.approve')}</button>
			{/if}
			{#if error}<p role="alert">{error}</p>{/if}
		</div>
		<CardSeparator />
	{/if}
	<ItemListName item={node} allowed={true} />
	<CardSeparator />
	<ItemCreatedAt item={node} />
	<CardSeparator />
	<NodeLastSeen {node} />
	<CardSeparator />
	<NodeOwner {node} />
	<CardSeparator />
	<NodeHostname {node} />
	<CardSeparator />
	<NodeExpiresAt {node} bind:loading />
	<CardSeparator />
	<NodeAddresses {node} />
	<CardSeparator />
	{#if node.availableRoutes.length > 0}
		<NodeRoutes {node} />
		<CardSeparator />
	{/if}
	<NodeRegistrationMethod {node} />
	<CardSeparator />
	<NodeTags {node} />
	<CardSeparator />
	<ItemDelete item={node} />

	<!--UserListName {node} />
	<CardSeparator />
	<UserListCreated {node} />
	<CardSeparator />
	<UserListNodes {node} />
	<CardSeparator />
	<UserListPreAuthKeys {node} />
	<CardSeparator />
	<UserListDelete {node} /-->
</CardListContainer>
