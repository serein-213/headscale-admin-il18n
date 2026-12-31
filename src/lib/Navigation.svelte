<script lang="ts">
	import { base } from '$app/paths';
	import { getDrawerStore } from '@skeletonlabs/skeleton';

	import RawMdiDevices from '~icons/mdi/devices';
	import RawMdiHome from '~icons/mdi/home';
	import RawMdiHomeGroupPlus from '~icons/mdi/home-group-plus';
	import RawMdiPerson from '~icons/mdi/person';
	import RawMdiRouter from '~icons/mdi/router';
	import RawMdiSecurity from '~icons/mdi/security';
	import RawMdiKeyChain from '~icons/mdi/key-chain';
	import RawMdiSettings from '~icons/mdi/settings';

	import { type Component } from 'svelte';
	import { page } from '$app/state';
	import { App } from '$lib/States.svelte';
	import { _ } from 'svelte-i18n';

	type NavigationProps = {
		labels?: boolean
	}

	let {
		labels = true,
	}: NavigationProps = $props()

	const DrawerStore = getDrawerStore();

	type Page = {
		path: string;
		nameKey: string;
		logo: Component;
	};

	const groups = $derived.by(() => {
		const inventory: Page[] = [
			{ path: '/users', nameKey: 'navigation.users', logo: RawMdiPerson },
			{ path: '/nodes', nameKey: 'navigation.nodes', logo: RawMdiDevices },
			{ path: '/routes', nameKey: 'navigation.routes', logo: RawMdiRouter },
		];
		const policy: Page[] = [
			{ path: '/deploy', nameKey: 'navigation.deploy', logo: RawMdiHomeGroupPlus },
			{ path: '/acls', nameKey: 'navigation.acls', logo: RawMdiSecurity },
			{ path: '/oauth', nameKey: 'navigation.oauth', logo: RawMdiKeyChain },
		];
		const system: Page[] = [
			{ path: '/settings', nameKey: 'navigation.settings', logo: RawMdiSettings },
		];

		if (!App.hasValidApi) {
			return [{ labelKey: 'nav.system', pages: system }];
		}

		return [
			{ labelKey: 'nav.overview', pages: [{ path: '/', nameKey: 'navigation.home', logo: RawMdiHome }] },
			{ labelKey: 'nav.inventory', pages: inventory },
			{ labelKey: 'nav.policy', pages: policy },
			{ labelKey: 'nav.system', pages: system },
		];
	});

	function isActive(path: string): boolean {
		const routeId = page.route.id ?? '';
		if (path === '/') {
			return routeId === '/';
		}
		return routeId === path || routeId.startsWith(`${path}/`);
	}
</script>

<nav class="hs-nav">
	{#each groups as group}
		<div class="hs-nav-group">
			{#if labels}
				<div class="hs-nav-label">{$_(group.labelKey)}</div>
			{/if}
			{#each group.pages as p}
				<a
					href="{base}{p.path}"
					class:is-active={isActive(p.path)}
					onclick={() => DrawerStore.close()}
				>
					<p.logo />
					{#if labels}
						<span>{$_(p.nameKey)}</span>
					{/if}
				</a>
			{/each}
		</div>
	{/each}
</nav>
