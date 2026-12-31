<script lang="ts">
	import { onMount } from 'svelte';
	import { getToastStore } from '@skeletonlabs/skeleton';
	import Page from '$lib/page/Page.svelte';
	import PageHeader from '$lib/page/PageHeader.svelte';
	import CopyValue from '$lib/parts/CopyValue.svelte';
	import TagList from '$lib/parts/TagList.svelte';
	import {
		createOAuthClient,
		deleteOAuthClient,
		getOAuthClients,
		type OAuthClient,
	} from '$lib/common/api';
	import { dateToStr, toastError, toastSuccess } from '$lib/common/funcs';
	import { _ } from 'svelte-i18n';

	const toastStore = getToastStore();
	const availableScopes = ['all', 'all:read', 'auth_keys', 'devices:core', 'routes', 'policy_file'];

	let clients = $state<OAuthClient[]>([]);
	let loading = $state(true);
	let unsupported = $state(false);
	let showCreate = $state(false);
	let creating = $state(false);
	let revokingId = $state<string | null>(null);
	let createdSecret = $state<{ clientId: string; secret: string } | null>(null);

	let description = $state('');
	let tagsInput = $state('tag:ci');
	let selectedScopes = $state<string[]>(['auth_keys', 'devices:core']);

	async function load() {
		loading = true;
		unsupported = false;
		try {
			clients = await getOAuthClients();
		} catch (e) {
			unsupported = true;
			clients = [];
		} finally {
			loading = false;
		}
	}

	function toggleScope(scope: string) {
		if (selectedScopes.includes(scope)) {
			selectedScopes = selectedScopes.filter((s) => s !== scope);
		} else {
			selectedScopes = [...selectedScopes, scope];
		}
	}

	async function handleCreate(event: SubmitEvent) {
		event.preventDefault();
		if (creating) return;
		creating = true;
		try {
			const tags = tagsInput
				.split(',')
				.map((t) => t.trim())
				.filter(Boolean)
				.map((t) => (t.startsWith('tag:') ? t : `tag:${t}`));
			const created = await createOAuthClient({
				description: description.trim() || 'OAuth client',
				tags,
				scopes: selectedScopes.length > 0 ? selectedScopes : ['devices:core'],
			});
			createdSecret = created.secret
				? { clientId: created.clientId ?? created.id, secret: created.secret }
				: null;
			clients = [created, ...clients];
			description = '';
			showCreate = false;
			toastSuccess($_('oauth.createdToast'), toastStore);
		} catch (e) {
			toastError($_('oauth.create'), toastStore, e instanceof Error ? e : undefined);
		} finally {
			creating = false;
		}
	}

	async function handleRevoke(client: OAuthClient) {
		if (revokingId) return;
		if (!confirm($_('oauth.revokeConfirm') + ' ' + (client.description || client.clientId || client.id))) return;
		revokingId = client.id;
		try {
			await deleteOAuthClient(client.id);
			clients = clients.filter((item) => item.id !== client.id);
			toastSuccess($_('oauth.deletedToast'), toastStore);
		} catch (e) {
			toastError($_('oauth.revoke'), toastStore, e instanceof Error ? e : undefined);
		} finally {
			revokingId = null;
		}
	}

	onMount(load);
</script>

<Page>
	<div class="hs-page">
		<PageHeader
			title={$_('oauth.title')}
			kicker={$_('nav.policy')}
			description={$_('oauth.subtitle')}
		>
			{#snippet actions()}
				{#if !unsupported}
					<button type="button" class="hs-btn hs-btn-primary" onclick={() => showCreate = !showCreate}>
						{showCreate ? $_('common.cancel') : $_('oauth.create')}
					</button>
				{/if}
			{/snippet}
		</PageHeader>

		{#if createdSecret}
			<section class="hs-section" style="border-color: color-mix(in srgb, var(--hs-warn) 45%, var(--hs-line));">
				<div class="hs-name">
					<span class="hs-dot is-warn"></span>
					<strong>{$_('oauth.secretOnce')}</strong>
				</div>
				<div class="grid gap-2">
					<div class="hs-sub">{$_('oauth.clientId')}: <CopyValue value={createdSecret.clientId} /></div>
					<div class="hs-sub">Secret: <CopyValue value={createdSecret.secret} /></div>
				</div>
				<div>
					<button type="button" class="hs-btn" onclick={() => createdSecret = null}>{$_('common.close')}</button>
				</div>
			</section>
		{/if}

		{#if showCreate}
			<form class="hs-section hs-form-narrow" onsubmit={handleCreate}>
				<div class="hs-field">
					<label for="oauth-desc">{$_('oauth.description')}</label>
					<input
						id="oauth-desc"
						class="hs-form-control"
						type="text"
						bind:value={description}
						placeholder={$_('oauth.descriptionPlaceholder')}
						required
					/>
				</div>
				<div class="hs-field">
					<label for="oauth-tags">{$_('oauth.tags')}</label>
					<input
						id="oauth-tags"
						class="hs-form-control"
						type="text"
						bind:value={tagsInput}
						placeholder={$_('oauth.tagsPlaceholder')}
					/>
				</div>
				<div class="hs-field">
					<span class="hs-sub">{$_('oauth.scopes')}</span>
					<div class="hs-toolbar">
						{#each availableScopes as scope}
							<button
								type="button"
								class="hs-chip"
								class:is-on={selectedScopes.includes(scope)}
								onclick={() => toggleScope(scope)}
							>
								<span class="hs-mono">{scope}</span>
							</button>
						{/each}
					</div>
				</div>
				<div class="hs-toolbar">
					<button type="submit" class="hs-btn hs-btn-primary" disabled={creating}>
						{creating ? '…' : $_('oauth.create')}
					</button>
					<button type="button" class="hs-btn" onclick={() => showCreate = false}>
						{$_('common.cancel')}
					</button>
				</div>
			</form>
		{/if}

		<div class="hs-table-wrap">
			{#if loading}
				<div class="hs-panel-body grid gap-3" aria-busy="true">
					<div class="hs-skeleton" style="width: 35%;"></div>
					<div class="hs-skeleton" style="width: 100%; height: 42px;"></div>
					<div class="hs-skeleton" style="width: 90%; height: 42px;"></div>
				</div>
			{:else if unsupported}
				<div class="hs-empty">{$_('oauth.unsupported')}</div>
			{:else if clients.length === 0}
				<div class="hs-empty">{$_('oauth.empty')}</div>
			{:else}
				<table class="hs-table">
					<thead>
						<tr>
							<th>{$_('oauth.description')}</th>
							<th>{$_('oauth.clientId')}</th>
							<th class="hs-col-wide">{$_('common.tags')}</th>
							<th>{$_('oauth.scopes')}</th>
							<th class="hs-col-wide">{$_('oauth.created')}</th>
							<th class="hs-num"></th>
						</tr>
					</thead>
					<tbody>
						{#each clients as client (client.id)}
							<tr>
								<td>
									<div class="hs-name">{client.description || '—'}</div>
								</td>
								<td>
									<CopyValue value={client.clientId ?? client.id} />
								</td>
								<td class="hs-col-wide">
									<TagList tags={client.tags ?? []} />
								</td>
								<td>
									<div class="hs-tags">
										{#each client.scopes ?? [] as scope}
											<span class="hs-tag">{scope}</span>
										{/each}
									</div>
								</td>
								<td class="hs-col-wide hs-mono hs-sub">
									{client.created || client.createdAt ? dateToStr(client.created || client.createdAt || '') : '—'}
								</td>
								<td class="hs-num">
									<button
										type="button"
										class="hs-btn hs-danger"
										disabled={revokingId === client.id}
										onclick={() => handleRevoke(client)}
									>
										{revokingId === client.id ? '…' : $_('oauth.revoke')}
									</button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</div>
	</div>
</Page>
