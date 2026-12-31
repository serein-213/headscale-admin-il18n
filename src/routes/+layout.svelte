<script lang="ts">
	import Navigation from '$lib/Navigation.svelte';
	import RawMdiGithub from '~icons/mdi/github';
	import RawMdiMenu from '~icons/mdi/menu';
	import RawMdiWeatherNight from '~icons/mdi/weather-night';
	import RawMdiWhiteBalanceSunny from '~icons/mdi/white-balance-sunny';
	import '../app.postcss';
	import '../fields.css';
	import '../styles/hljs.css';
	import '../styles/premium.css';
	import {
		Modal,
		Toast,
		getDrawerStore,
		getToastStore,
		initializeStores,
		modeCurrent,
		setModeCurrent,
		setModeUserPrefers,
		type DrawerSettings,
	} from '@skeletonlabs/skeleton';

	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';

	initializeStores();

	const DrawerStore = getDrawerStore();

	let drawerSettings = $state({
		id: 'navDrawer',
		position: 'left',
		width: 'w-72',
		padding: '',
	}) as DrawerSettings;

	import hljs from 'highlight.js';
	
	import { storeHighlightJs } from '@skeletonlabs/skeleton';
	storeHighlightJs.set(hljs);

	import { computePosition, autoUpdate, flip, shift, offset, arrow } from '@floating-ui/dom';
	import { storePopup } from '@skeletonlabs/skeleton';
	import { onMount } from 'svelte';
	storePopup.set({ computePosition, autoUpdate, flip, shift, offset, arrow });

	import PageDrawer from '$lib/page/PageDrawer.svelte';
	import CommandPalette from '$lib/parts/CommandPalette.svelte';
	import { createPopulateErrorHandler } from '$lib/common/errors';
		import { getServerVersion } from '$lib/common/api';
	import { App } from '$lib/States.svelte';
	import { setTheme } from '$lib/common/themes';
	import '$lib/i18n';
	import { locale, waitLocale, _, isLoading } from 'svelte-i18n';
	import LanguageGate from '$lib/page/LanguageGate.svelte';
	import { hasStoredLocalePreference, persistLocalePreference, type SupportedLocale } from '$lib/i18n';
	import { isDemoMode } from '$lib/demo/mode';

	let { children } = $props()

	let ToastStore = $state(getToastStore());
	let appReady = $state(false);
	let showLanguageGate = $state(false);
	let booting = $state(false);
	let paletteOpen = $state(false);
	let serverVersion = $state<string | null>(null);
	const demo = isDemoMode();

	const crumb = $derived.by(() => {
		const rawPath = $page.url.pathname.replace(/\/+$/, '') || '/';
		const basePath = base.replace(/\/+$/, '');
		const path = (basePath && rawPath.startsWith(basePath) ? rawPath.slice(basePath.length) : rawPath) || '/';
		if (path === '/' || path === '') return $_('navigation.home');
		if (path.startsWith('/users')) return $_('navigation.users');
		if (path.startsWith('/nodes')) return $_('navigation.nodes');
		if (path.startsWith('/routes')) return $_('navigation.routes');
		if (path.startsWith('/deploy')) return $_('navigation.deploy');
		if (path.startsWith('/acls')) return $_('navigation.acls');
		if (path.startsWith('/oauth')) return $_('navigation.oauth');
		if (path.startsWith('/settings')) return $_('navigation.settings');
		return path;
	});

	async function initializeApp() {
		if (booting) return;
		booting = true;
		try {
			locale.set(App.language.value);
			await waitLocale();
			setTheme(App.theme.value || 'hs');
			if (demo) App.enableDemoSession();
			await App.populateAll(createPopulateErrorHandler(ToastStore), true);
			appReady = true;
			getServerVersion().then((v) => { if (v?.version) serverVersion = v.version; }).catch(() => {});
			if (!App.hasValidApi) goto(`${base}/settings`);
		} finally {
			booting = false;
		}
	}

	function toggleColorMode() {
		const nextIsLight = document.documentElement.classList.contains('dark');
		setModeUserPrefers(nextIsLight);
		setModeCurrent(nextIsLight);
		document.documentElement.classList.toggle('dark', !nextIsLight);
	}

	async function handleLanguageSelected(language: SupportedLocale) {
		App.language.value = language;
		locale.set(language);
		showLanguageGate = false;
		await waitLocale();
		await initializeApp();
	}

	onMount(async () => {
		await waitLocale();
		if (demo) {
			if (!hasStoredLocalePreference()) {
				persistLocalePreference('zh');
				App.language.value = 'zh';
			}
			await initializeApp();
			return;
		}
		if (!hasStoredLocalePreference()) {
			setTheme(App.theme.value || 'hs');
			showLanguageGate = true;
			appReady = true;
			return;
		}
		await initializeApp();
	});
</script>

{#if showLanguageGate}
	<LanguageGate onSelect={handleLanguageSelected} selecting={booting} />
{:else if !appReady}
	<div class="hs-boot">{$isLoading ? 'Loading' : $_('common.loading')}</div>
{:else}
	<Toast buttonDismiss="hs-toast-dismiss" buttonDismissLabel="×" rounded="rounded-xl" shadow="shadow-lg" />
	<PageDrawer />
	<CommandPalette bind:open={paletteOpen} onToggleTheme={toggleColorMode} />
	<Modal background="hs-modal-surface" />
	<div class="hs-shell">
		<aside class="hs-sidebar">
			<div class="hs-brand">
				<div class="hs-brand-mark">H</div>
				<div>
					<div class="hs-brand-name">{$isLoading ? 'Headscale' : $_('app.title')}</div>
					{#if demo}<div class="hs-brand-meta">{$_('app.demo')}</div>{/if}
				</div>
			</div>
			<Navigation />
			<div class="hs-sidebar-foot">
				{#if serverVersion}<div class="hs-mono">Headscale {serverVersion}</div>{/if}{#if demo}{$_('app.demoHint')}{:else if !serverVersion}Headscale control plane{/if}
			</div>
		</aside>
		<div class="hs-main">
			<header class="hs-topbar">
				<div class="hs-crumb">
					<button
						aria-label={$_("nav.openMenu")}
						class="hs-ghost-btn hs-menu-btn"
						onclick={() => DrawerStore.open(drawerSettings)}
					>
						<RawMdiMenu />
					</button>
					<span class="hs-crumb-root">{$isLoading ? 'Headscale' : $_('app.title')}</span>
					<span class="hs-crumb-root">/</span>
					<strong>{crumb}</strong>
					{#if demo}
						<span class="hs-pill">{$_('app.demo')}</span>
					{/if}
				</div>
				<div class="hs-topbar-actions">
					<button
						type="button"
						class="hs-cmd-trigger"
						onclick={() => paletteOpen = true}
						aria-label={$_('cmd.placeholder')}
					>
						<span aria-hidden="true">⌕</span>
						<span class="hs-cmd-trigger-text">{$_('cmd.trigger')}</span>
						<kbd class="hs-kbd">⌘K</kbd>
					</button>
					<button
						type="button"
						class="hs-ghost-btn hs-icon-btn"
						onclick={toggleColorMode}
						aria-label={$_("nav.toggleTheme")}
						title={$modeCurrent ? $_("nav.switchToDark") : $_("nav.switchToLight")}
					>
						{#if $modeCurrent}
							<RawMdiWeatherNight />
						{:else}
							<RawMdiWhiteBalanceSunny />
						{/if}
					</button>
					<a
						class="hs-ghost-btn hs-icon-btn"
						href="https://github.com/serein-213/headscale-admin-il18n"
						target="_blank"
						rel="noreferrer"
						title="GitHub"
						aria-label="GitHub"
					>
						<RawMdiGithub />
					</a>
				</div>
			</header>
			<div class="hs-content">
				{#if App.hasValidApi || $page.url.pathname.includes('/settings')}
					{@render children()}
				{/if}
			</div>
		</div>
	</div>
{/if}
