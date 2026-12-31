<script lang="ts">
	import { matchesKey } from '$lib/common/api/v0';
	import { ALL_THEMES, setTheme } from '$lib/common/themes';
	import {
		getTime,
		getTimeDifference,
		getTimeDifferenceColor,
		dateToStr,
		toastSuccess,
	} from '$lib/common/funcs';

	import { page } from '$app/state';
	import { debug } from '$lib/common/debug';
	import { createPopulateErrorHandler } from '$lib/common/errors';
	import type { ApiKey, ApiKeyInfo, ExpirationMessage } from '$lib/common/types';
	import Page from '$lib/page/Page.svelte';
	import PageHeader from '$lib/page/PageHeader.svelte';
	import { getToastStore, getModalStore } from '@skeletonlabs/skeleton';
	import { refreshApiKey, getApiKeys, deleteApiKey, createApiKey, backfillNodeIPs } from '$lib/common/api';

	// icons
	import RawMdiContentSaveOutline from '~icons/mdi/content-save-outline';
	import RawMdiOrbit from '~icons/mdi/orbit-variant';
	import RawMdiEye from '~icons/mdi/eye-outline';
	import RawMdiEyeOff from '~icons/mdi/eye-off-outline';
	import RawMdiKey from '~icons/mdi/key-variant';
	import RawMdiDelete from '~icons/mdi/delete-outline';
	import RawMdiPlus from '~icons/mdi/plus';

	import { App } from '$lib/States.svelte';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { _, locale } from 'svelte-i18n';
	import ServerDiagnostics from '$lib/parts/ServerDiagnostics.svelte';
	import { onMount } from 'svelte';
	import { LOCALE_OPTIONS, type SupportedLocale } from '$lib/i18n';
	import { isDemoMode } from '$lib/demo/mode';

	type Settings = {
		apiUrl: string;
		apiKey: string;
		apiTtl: number;
		theme: string;
		debug: boolean;
		language: SupportedLocale;
		rememberMe: boolean;
	};

	let settings = $state<Settings>({
		apiUrl: App.apiUrl.value,
		apiKey: App.apiKey.value,
		apiTtl: App.apiTtl.value / 1000,
		debug: App.debug.value,
		theme: App.theme.value,
		language: App.language.value,
		rememberMe: App.apiRememberMe.value,
	});

	const ToastStore = getToastStore();
	const ModalStore = getModalStore();

	let apiKeyInfo = $derived(App.apiKeyInfo.value);
	let apiKeyShow = $state(false);
	let loading = $state(false);
	
	// API Keys Management
	let apiKeys = $state<ApiKey[]>([]);
	let loadingApiKeys = $state(false);
	let newApiKeyExpiration = $state(90);
	
	// Backfill Node IPs
	let backfillChanges = $state<string[]>([]);
	let loadingBackfill = $state(false);

	const apiKeyExpirationMessage: ExpirationMessage = $derived.by(() => {
		if (apiKeyInfo.expires !== ''){
			const td = getTimeDifference(getTime(apiKeyInfo.expires));
			return {
				message: td.message,
				color: getTimeDifferenceColor(td),
			};
		} else {
			return { message: '', color: '' };
		}
	});

	async function saveSettings(event?: Event) {
		event?.preventDefault()

		loading = true;
		try {
			if(settings.apiUrl === '') {
				settings.apiUrl = page.url.origin
			}
			// Trim inputs to avoid common copy-paste errors
			settings.apiUrl = settings.apiUrl.trim();
			settings.apiKey = settings.apiKey.trim();

			App.apiRememberMe.value = settings.rememberMe
			App.apiUrl.value = settings.apiUrl
			App.apiKey.value = settings.apiKey
			App.apiTtl.value = settings.apiTtl * 1000
			App.debug.value = settings.debug
			App.theme.value = settings.theme
			App.language.value = settings.language
			App.apiKeyInfo.value = {
				expires: '',
				authorized: null,
				informedUnauthorized: false,
				informedExpiringSoon: false,
			};
			
			const handler = createPopulateErrorHandler(ToastStore);
			await App.populateApiKeyInfo().catch(handler);
			await App.populateAll(handler, false);

			if (App.hasValidApi) {
				toastSuccess($_('settings.savedSettings'), ToastStore);
				goto(`${base}/`);
			}
		} catch (err) {
			debug(err);
		} finally {
			loading = false;
		}
	}

	async function loadApiKeys() {
		loadingApiKeys = true;
		try {
			apiKeys = await getApiKeys();
		} catch (error) {
			debug('Failed to load API keys:', error);
		} finally {
			loadingApiKeys = false;
		}
	}

	async function handleCreateApiKey() {
		loading = true;
		try {
			const newKey = await createApiKey(newApiKeyExpiration);
			toastSuccess($_('settings.apiKeyCreated'), ToastStore);
			await loadApiKeys();
			// Optionally show the new key in a modal
			ModalStore.trigger({
				type: 'alert',
				title: $_('settings.apiKeyCreated'),
				body: `<code class="code break-all">${newKey}</code><br><br><small>${$_('settings.deleteApiKeyWarning')}</small>`,
			});
		} catch (error) {
			debug('Failed to create API key:', error);
		} finally {
			loading = false;
		}
	}

	async function handleDeleteApiKey(apiKey: ApiKey) {
		const isDeletingCurrent = matchesKey(App.apiKey.value, apiKey.prefix);
		
		ModalStore.trigger({
			type: 'confirm',
			title: $_('settings.deleteApiKeyConfirm'),
			body: `${isDeletingCurrent ? '<strong>' + $_('settings.deletingCurrentKey') + '</strong><br><br>' : ''}${$_('settings.deleteApiKeyWarning')}<br><br>Prefix: <code>${apiKey.prefix}</code>`,
			response: async (r: boolean) => {
				if (r) {
					loading = true;
					try {
						if (!await deleteApiKey(apiKey.prefix)) throw new Error($_('settings.deleteApiKeyConfirm'));
						toastSuccess($_('settings.apiKeyDeleted'), ToastStore);
						await loadApiKeys();
					} catch (error) {
						debug('Failed to delete API key:', error);
					} finally {
						loading = false;
					}
				}
			},
		});
	}

	onMount(() => {
		if (App.hasValidApi) {
			loadApiKeys();
		}
	});
	
	async function handleBackfillDryRun() {
		loadingBackfill = true;
		try {
			if (App.nodes.value.length === 0) {
				await App.populateNodes();
			}
			backfillChanges = App.nodes.value
				.filter((node) => !node.ipAddresses || node.ipAddresses.length === 0)
				.map((node) => `${node.givenName || node.name} (#${node.id}) has no assigned IP addresses`);
			if (backfillChanges.length === 0) {
				toastSuccess($_('common.noChangesNeeded'), ToastStore);
			}
		} catch (error) {
			debug('Failed to run backfill dry run:', error);
		} finally {
			loadingBackfill = false;
		}
	}
	
	async function handleBackfillApply() {
		ModalStore.trigger({
			type: 'confirm',
			title: $_('common.backfillNodeIPs'),
			body: $_('common.backfillConfirmDesc') + '<br><br>' + $_('common.backfillChanges') + '<br><br>' + backfillChanges.map(c => `<code class="code text-xs">${c}</code>`).join('<br>'),
			response: async (r: boolean) => {
				if (r) {
					loadingBackfill = true;
					try {
						const applied = await backfillNodeIPs(true);
						await App.populateNodes();
						toastSuccess($_('common.backfillCompleted', { values: { count: applied.length } }), ToastStore);
						backfillChanges = [];
					} catch (error) {
						debug('Failed to apply backfill:', error);
					} finally {
						loadingBackfill = false;
					}
				}
			}
		});
	}
</script>

<Page classes="items-start">
	<div class="hs-page">
	<PageHeader title={$_('settings.title')} kicker={$_('nav.system')} description={$_('settings.subtitle')} />
	<form onsubmit={saveSettings} class="hs-section">
		<div class="space-y-6">
			{#if isDemoMode()}
				<div class="hs-status-line">
					<div class="text-sm">{$_('app.demoHint')}</div>
				</div>
			{/if}
			<div>
				<label for="api-url" class="block text-lg font-medium">{$_('settings.apiUrl')}</label>
				<input
					id="api-url"
					class="mt-1 block w-full input rounded-md"
					type="text"
					placeholder={page.url.origin}
					disabled={loading}
					bind:value={settings.apiUrl}
				/>
			</div>

			<div>
				<label for="api-key" class="block text-lg font-medium">{$_('settings.apiKey')}</label>
				<div class="mt-1 flex items-center">
					<input
						id="api-key"
						class="flex-1 input rounded-md"
						type={apiKeyShow ? "text" : "password"}
						placeholder={$_('settings.apiKeyPlaceholder')}
						disabled={loading}
						bind:value={settings.apiKey}
					/>
					<button
						type="button"
						disabled={loading}
						class="ml-2 p-2 rounded-md text-[var(--hs-muted)] focus:outline-none"
						onclick={() => { apiKeyShow = !apiKeyShow; }}
						aria-label={apiKeyShow ? $_('settings.hideApiKey') : $_('settings.showApiKey')}
					>
						{#if apiKeyShow}
							<RawMdiEyeOff class="w-5 h-5" />
						{:else}
							<RawMdiEye class="w-5 h-5" />
						{/if}
					</button>
					<button
						type="button"
						disabled={loading}
						class="ml-2 p-2 rounded-md text-[var(--hs-muted)] focus:outline-none"
						onclick={async () => {
							loading = true;
							try {
								await refreshApiKey();
								settings.apiKey = App.apiKey.value;
								saveSettings();
							} finally {
								loading = false;
							}
						}}
						aria-label={$_('settings.refreshApiKey')}
					>
						<RawMdiOrbit />
					</button>
				</div>
				{#if apiKeyInfo.authorized !== null}
					<div class="mt-2 text-sm">
						<span class={apiKeyInfo.authorized ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
							{apiKeyInfo.authorized ? $_('settings.authorized') : $_('settings.notAuthorized')}
						</span>
						{#if apiKeyInfo.authorized && apiKeyExpirationMessage.message}
							<span class="ml-2 text-[var(--hs-muted)]">
								{$_('settings.expiresIn')}: {apiKeyExpirationMessage.message}
							</span>
						{/if}
					</div>
				                {:else if loading}
									<div class="mt-2 text-sm text-yellow-500 dark:text-yellow-400">{$_('settings.checkingAuth')}</div>
								{/if}
							</div>
				
							<div class="flex items-center space-x-2">
								<input
									id="remember-me"
									type="checkbox"
									class="checkbox"
									disabled={loading}
									bind:checked={settings.rememberMe}
								/>
								<label for="remember-me" class="text-sm font-medium cursor-pointer">
									{$_('settings.rememberMe')}
								</label>
							</div>

							{#if App.hasValidApi}
								<details class="hs-disclosure"><summary><RawMdiKey /> {$_('settings.apiKeysManagement')}</summary>
											<div class="space-y-4 pt-2">
												<div class="flex items-center justify-between">
													<h3 class="text-md font-medium">{$_('settings.createNewApiKey')}</h3>
													<div class="flex items-center space-x-2">
														<label for="expiration-days" class="text-sm">{$_('settings.expirationDays')}:</label>
														<select
															id="expiration-days"
															class="select w-32"
															bind:value={newApiKeyExpiration}
															disabled={loading}
														>
															<option value={30}>30</option>
															<option value={90}>90</option>
															<option value={180}>180</option>
															<option value={365}>365</option>
															<option value={0}>{$_('settings.neverExpire')}</option>
														</select>
														<button
															type="button"
															class="hs-btn hs-btn-primary"
															disabled={loading}
															onclick={handleCreateApiKey}
														>
															<RawMdiPlus class="w-4 h-4" />
															{$_('common.create')}
														</button>
													</div>
												</div>

												<div class="border-t border-[var(--hs-line)] pt-4">
													<h3 class="text-md font-medium mb-3">{$_('settings.apiKeysList')}</h3>
													{#if loadingApiKeys}
														<p class="text-sm text-[var(--hs-muted)]">{$_('settings.loadingApiKeys')}</p>
													{:else if apiKeys.length === 0}
														<p class="text-sm text-[var(--hs-muted)]">{$_('settings.noApiKeys')}</p>
													{:else}
														<div class="overflow-x-auto">
															<table class="table table-hover">
																<thead>
																	<tr>
																		<th>{$_('settings.prefix')}</th>
																		<th>{$_('settings.createdAt')}</th>
																		<th>{$_('settings.lastSeen')}</th>
																		<th>{$_('settings.expiration')}</th>
																		<th class="text-right">{$_('common.delete')}</th>
																	</tr>
																</thead>
																<tbody>
																	{#each apiKeys as apiKey (apiKey.id)}
																		{@const isExpired = apiKey.expiration && new Date(apiKey.expiration) < new Date()}
																		{@const isCurrent = matchesKey(App.apiKey.value, apiKey.prefix)}
																		<tr class:table-row-checked={isCurrent}>
																			<td>
																				<code class="code text-xs">{apiKey.prefix}</code>
																				{#if isCurrent}
																					<span class="hs-badge-ok ml-2">Current</span>
																				{/if}
																			</td>
																			<td class="text-sm">{dateToStr(apiKey.createdAt)}</td>
																			<td class="text-sm">{apiKey.lastSeen ? dateToStr(apiKey.lastSeen) : '-'}</td>
																			<td class="text-sm">
																				{#if apiKey.expiration}
																					<span class:text-red-500={isExpired}>
																						{dateToStr(apiKey.expiration)}
																					</span>
																					{#if isExpired}
																						<span class="hs-badge-bad ml-2">Expired</span>
																					{/if}
																				{:else}
																					-
																				{/if}
																			</td>
																			<td class="text-right">
																				<button
																					type="button"
																					class="hs-btn hs-danger"
																					disabled={loading}
																					onclick={() => handleDeleteApiKey(apiKey)}
																					aria-label="Delete API Key"
																				>
																					<RawMdiDelete class="w-4 h-4" />
																				</button>
																			</td>
																		</tr>
																	{/each}
																</tbody>
															</table>
														</div>
													{/if}
												</div>
											</div>
										</details>

							<div class="grid grid-cols-1 md:grid-cols-4 gap-6 items-start mt-4">
								<div class="col-span-1">
									<label for="api-ttl" class="block text-sm font-semibold opacity-70 uppercase tracking-wider mb-2">{$_('settings.apiTtl')}</label>
									<div class="input-group input-group-divider grid-cols-[1fr_auto]">
										<input
											id="api-ttl"
											type="number"
											min="1"
											disabled={loading}
											bind:value={settings.apiTtl}
											placeholder="60"
										/>
										<div class="input-group-shim text-xs opacity-50">SEC</div>
									</div>
								</div>
				
								<div class="col-span-1 md:col-span-3">
									<label class="flex items-center gap-3 mb-3">
                                        <input id="debugging" name="debugging" type="checkbox" disabled={loading} bind:checked={settings.debug} />
                                        {$_('settings.debugging')}
                                    </label>
                                    <details class="hs-disclosure"><summary><RawMdiOrbit /> {$_('settings.debugging')} · {$_('common.backfillNodeIPs')}</summary>
											<div class="flex flex-col space-y-4 pt-2">
												<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
													<button type="button" class="hs-btn" onclick={() => console.log(JSON.stringify(App.users.value, null, 4))}>
														{$_('settings.logUsers')}
													</button>
													<button type="button" class="hs-btn" onclick={() => console.log(JSON.stringify(App.nodes.value, null, 4))}>
														{$_('settings.logNodes')}
													</button>
													<button type="button" class="hs-btn" onclick={() => console.log(JSON.stringify(App.preAuthKeys.value, null, 4))}>
														{$_('settings.logPreAuthKeys')}
													</button>
													<button type="button" class="hs-btn" onclick={() => console.log(JSON.stringify(App.apiKeyInfo.value, null, 4))}>
														{$_('settings.logApiKeyInfo')}
													</button>
												</div>
												<div class="border-t border-[var(--hs-line)]"></div>
												<div class="space-y-3">
													<h3 class="text-md font-medium">{$_('common.backfillNodeIPs')}</h3>
													<p class="text-sm text-[var(--hs-muted)]">
														{$_('common.backfillNodeIPsDesc')}
													</p>
													<div class="flex items-center space-x-2">
														<button
															type="button"
															class="hs-btn"
															disabled={loadingBackfill}
															onclick={handleBackfillDryRun}
														>
															{$_('common.dryRun')}
														</button>
														{#if backfillChanges.length > 0}
															<button
																type="button"
																class="hs-btn hs-btn-primary"
																disabled={loadingBackfill}
																onclick={handleBackfillApply}
															>
																{$_('common.applyChanges')}
															</button>
														{/if}
													</div>
													{#if backfillChanges.length > 0}
														<div class="border-t border-[var(--hs-line)] pt-3">
															<h4 class="text-sm font-medium mb-2">{$_('common.backfillChanges')}</h4>
															<div class="space-y-1 max-h-48 overflow-y-auto">
																{#each backfillChanges as change}
																	<code class="code text-xs block">{change}</code>
																{/each}
															</div>
														</div>
													{/if}
												</div>
											</div>
										</details>
							</div>
						</div>
						{/if}
				
							<div>				<label for="theme-selector" class="block text-lg font-medium">{$_('settings.theme')}</label>
				<select
					id="theme-selector"
					class="mt-1 block w-full select rounded-md"
					bind:value={App.theme.value}
					onchange={() => {
						setTheme(App.theme.value)
						settings.theme = App.theme.value
					}}
				>
					{#each ALL_THEMES as theme}
						<option value={theme}>{theme}</option>
					{/each}
				</select>
			</div>

			<div>
				<label for="language-selector" class="block text-lg font-medium">{$_('settings.language')}</label>
				<select
					id="language-selector"
					class="mt-1 block w-full select rounded-md"
					bind:value={settings.language}
					onchange={() => {
						App.language.value = settings.language;
						locale.set(settings.language);
					}}
				>
					{#each LOCALE_OPTIONS as language}
						<option value={language.code}>{language.label}</option>
					{/each}
				</select>
			</div>

			<div class="flex justify-end">
				<button
					type="submit"
					disabled={loading || !settings.apiKey}
					class="hs-btn hs-btn-primary"
				>
					<RawMdiContentSaveOutline class="w-4 h-4" />
					{$_('settings.save')}
				</button>
			</div>
		</div>
	</form>
	</div>
	<ServerDiagnostics />
</Page>
