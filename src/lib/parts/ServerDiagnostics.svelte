<script lang="ts">
	import { onMount } from 'svelte';
	import {
		getServerConfig,
		getServerMe,
		getServerVersion,
		type ServerMeInfo,
		type ServerVersionInfo,
	} from '$lib/common/api';
	import { _ } from 'svelte-i18n';

	let versionInfo = $state<ServerVersionInfo | null>(null);
	let meInfo = $state<ServerMeInfo | null>(null);
	let configData = $state<Record<string, unknown> | null>(null);
	let loadingConfig = $state(false);
	let configError = $state('');

	onMount(async () => {
		try {
			const [ver, me] = await Promise.allSettled([getServerVersion(), getServerMe()]);
			if (ver.status === 'fulfilled') versionInfo = ver.value;
			if (me.status === 'fulfilled') meInfo = me.value;
		} catch {
			// Legacy Headscale (<0.30) does not expose /version or /me.
		}
	});

	async function loadConfig() {
		loadingConfig = true;
		configError = '';
		try {
			configData = await getServerConfig();
		} catch (e) {
			configError = e instanceof Error ? e.message : String(e);
		} finally {
			loadingConfig = false;
		}
	}
</script>

{#if versionInfo || meInfo}
	<section id="diagnostics" class="hs-section">
		<h2>{$_('settings.serverInfo')}</h2>
		<dl class="hs-kv" style="padding: 0;">
			{#if versionInfo?.version}
				<dt>{$_('settings.serverVersion')}</dt>
				<dd class="hs-mono">
					{versionInfo.version}{#if versionInfo.commit} <span class="hs-sub">({versionInfo.commit.slice(0, 7)})</span>{/if}
				</dd>
			{/if}
			{#if meInfo}
				<dt>{$_('settings.identity')}</dt>
				<dd>
					<span class="hs-mono">{meInfo.name || meInfo.id || '—'}</span>
					{#if meInfo.type}
						<span class="hs-tag" style="margin-left: 6px;">{meInfo.type}</span>
					{/if}
					{#if meInfo.scopes?.length}
						<div class="hs-tags" style="margin-top: 6px;">
							{#each meInfo.scopes as scope}
								<span class="hs-tag">{scope}</span>
							{/each}
						</div>
					{/if}
				</dd>
			{/if}
		</dl>
		<div class="hs-toolbar">
			<button type="button" class="hs-btn" disabled={loadingConfig} onclick={loadConfig}>
				{loadingConfig ? '…' : $_('settings.showConfig')}
			</button>
		</div>
		{#if configError}
			<p class="hs-sub" role="alert">{configError}</p>
		{/if}
		{#if configData}
			<pre class="hs-pre-code hs-mono" style="padding: 12px 14px; overflow: auto; max-height: 280px; font-size: 12px;">{JSON.stringify(configData, null, 2)}</pre>
		{/if}
	</section>
{/if}
