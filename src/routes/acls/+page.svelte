<script lang="ts">
	import { getToastStore } from '@skeletonlabs/skeleton';
	import { onMount } from 'svelte';
	import JWCC from 'json5'

	import { ACLBuilder, type ACL } from '$lib/common/acl.svelte';
	import { debug } from '$lib/common/debug';
	import { getPolicy, reloadPolicy } from '$lib/common/api';
	import { toastError, toastSuccess } from '$lib/common/funcs';
	import Page from '$lib/page/Page.svelte';
	import PageHeader from '$lib/page/PageHeader.svelte';

	import Config from './Config.svelte';
	import Groups from './Groups.svelte';
	import Hosts from './Hosts.svelte';
	import Policies from './Policies.svelte';
	import TagOwners from './TagOwners.svelte'
	import SshRules from './SshRules.svelte';
	import { _ } from 'svelte-i18n';

	const ToastStore = getToastStore()

	let acl = $state(ACLBuilder.defaultACL());
	let loading = $state(false)
	let reloading = $state(false)
	let initialLoading = $state(true)

	async function handleReloadPolicy() {
		if (reloading) return;
		reloading = true;
		try {
			await reloadPolicy();
			const policy = await getPolicy();
			acl = ACLBuilder.fromPolicy(JWCC.parse<ACL>(policy));
			toastSuccess($_('acls.policyReloaded'), ToastStore);
		} catch (e) {
			toastError($_('acls.reloadPolicy'), ToastStore, e instanceof Error ? e : undefined);
		} finally {
			reloading = false;
		}
	}
	let tabSet: number = $state(0);
	const tabs = [
		{ name: 'groups', titleKey: 'acls.groups' },
		{ name: 'tag-owners', titleKey: 'acls.tagOwners' },
		{ name: 'hosts', titleKey: 'acls.hosts' },
		{ name: 'policies', titleKey: 'acls.policies' },
		{ name: 'ssh', titleKey: 'acls.sshRules' },
		{ name: 'config', titleKey: 'acls.config' },
	];

	onMount(() => {
		getPolicy().then(policy => {
			acl = ACLBuilder.fromPolicy(JWCC.parse<ACL>(policy))
		}).catch(reason => {
			debug("failed to get policy:", reason)
			toastError(`Unable to get policy from server.`, ToastStore, reason)
		}).finally(() => {
			initialLoading = false
		})
	});
</script>

<Page>
	<div class="hs-page">
		<PageHeader
			title={$_('acls.title')}
			kicker={$_('nav.policy')}
			description={$_('acls.subtitle')}
		>
			{#snippet actions()}
				<button type="button" class="hs-btn" disabled={reloading} onclick={handleReloadPolicy}>
					{reloading ? '…' : $_('acls.reloadPolicy')}
				</button>
			{/snippet}
		</PageHeader>
		<div class="hs-tabs">
			{#each tabs as tab, i}
				<button type="button" class:is-on={tabSet === i} onclick={() => tabSet = i}>
					{$_(tab.titleKey)}
				</button>
			{/each}
		</div>
		<div class="hs-panel hs-panel-body">
			{#if initialLoading}
				<div class="grid gap-3 py-2" aria-busy="true" aria-label={$_('common.loading')}>
					<div class="hs-skeleton" style="width: 38%;"></div>
					<div class="hs-skeleton" style="width: 100%; height: 42px;"></div>
					<div class="hs-skeleton" style="width: 100%; height: 42px;"></div>
					<div class="hs-skeleton" style="width: 82%; height: 42px;"></div>
				</div>
			{:else}
			{#if tabs[tabSet].name == 'groups'}
				<Groups bind:loading bind:acl />
			{:else if tabs[tabSet].name == 'tag-owners'}
				<TagOwners bind:loading bind:acl />
			{:else if tabs[tabSet].name == 'hosts'}
				<Hosts bind:loading bind:acl />
			{:else if tabs[tabSet].name == 'policies'}
				<Policies bind:loading bind:acl />
			{:else if tabs[tabSet].name == 'ssh'}
				<SshRules bind:loading bind:acl />
			{:else if tabs[tabSet].name == 'config'}
				<Config bind:loading bind:acl />
			{/if}
			{/if}
		</div>
	</div>
</Page>
