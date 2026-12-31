<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { App } from '$lib/States.svelte';
	import { _ } from 'svelte-i18n';
	import { getToastStore } from '@skeletonlabs/skeleton';
	import { createPopulateErrorHandler } from '$lib/common/errors';
	import { primaryIpv4 } from '$lib/common/funcs';

	let {
		open = $bindable(false),
		onToggleTheme,
	}: {
		open?: boolean;
		onToggleTheme: () => void;
	} = $props();

	type PaletteItem = {
		id: string;
		group: 'page' | 'node' | 'user' | 'action';
		title: string;
		subtitle?: string;
		badge?: string;
		keywords?: string;
		run: () => void;
	};

	const toastStore = getToastStore();
	let query = $state('');
	let activeIndex = $state(0);
	let inputEl = $state<HTMLInputElement | null>(null);

	const allItems = $derived.by<PaletteItem[]>(() => {
		const pages: PaletteItem[] = [
			{ id: 'page-home', group: 'page', title: $_('navigation.home'), subtitle: $_('nav.overview'), keywords: 'home dashboard overview 首页 概览', run: () => goto(`${base}/`) },
			{ id: 'page-nodes', group: 'page', title: $_('navigation.nodes'), subtitle: $_('nav.inventory'), keywords: 'nodes machines devices 节点 设备', run: () => goto(`${base}/nodes`) },
			{ id: 'page-users', group: 'page', title: $_('navigation.users'), subtitle: $_('nav.inventory'), keywords: 'users accounts keys 用户 密钥', run: () => goto(`${base}/users`) },
			{ id: 'page-routes', group: 'page', title: $_('navigation.routes'), subtitle: $_('nav.inventory'), keywords: 'routes subnet exit 路由 子网', run: () => goto(`${base}/routes`) },
			{ id: 'page-acls', group: 'page', title: $_('navigation.acls'), subtitle: $_('nav.policy'), keywords: 'acls policy rules ssh 访问控制 策略', run: () => goto(`${base}/acls`) },
			{ id: 'page-oauth', group: 'page', title: $_('navigation.oauth'), subtitle: $_('nav.policy'), keywords: 'oauth client secret token ci 令牌 客户端', run: () => goto(`${base}/oauth`) },
			{ id: 'page-deploy', group: 'page', title: $_('navigation.deploy'), subtitle: $_('nav.system'), keywords: 'deploy tailscale cli 部署', run: () => goto(`${base}/deploy`) },
			{ id: 'page-settings', group: 'page', title: $_('navigation.settings'), subtitle: $_('nav.system'), keywords: 'settings api theme language 设置', run: () => goto(`${base}/settings`) },
		];

		const actions: PaletteItem[] = [
			{
				id: 'act-theme',
				group: 'action',
				title: $_('nav.toggleTheme'),
				subtitle: $_('cmd.actionTheme'),
				keywords: 'theme dark light mode 主题 深色 浅色',
				run: () => onToggleTheme(),
			},
			{
				id: 'act-refresh',
				group: 'action',
				title: $_('status.refresh'),
				subtitle: $_('cmd.actionRefresh'),
				keywords: 'refresh reload sync 刷新 同步',
				run: () => {
					App.populateAll(createPopulateErrorHandler(toastStore), false);
				},
			},
		];

		const nodes: PaletteItem[] = App.nodes.value.map((n) => {
			const ipv4 = primaryIpv4(n.ipAddresses);
			return {
				id: `node-${n.id}`,
				group: 'node',
				title: n.givenName,
				subtitle: [n.user.name, ipv4].filter(Boolean).join(' · '),
				badge: n.approved === false ? $_('cards.pendingApproval') : n.online ? $_('common.online') : $_('common.offline'),
				keywords: `${n.name} ${n.givenName} ${ipv4} ${n.tags.join(' ')} ${n.os ?? ''}`,
				run: () => goto(`${base}/nodes/${n.id}`),
			};
		});

		const users: PaletteItem[] = App.users.value.map((u) => ({
			id: `user-${u.id}`,
			group: 'user',
			title: u.displayName || u.name,
			subtitle: u.email || u.name,
			keywords: `${u.name} ${u.displayName ?? ''} ${u.email ?? ''}`,
			run: () => goto(`${base}/users`),
		}));

		return [...pages, ...actions, ...nodes, ...users];
	});

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return allItems.slice(0, 14);
		return allItems
			.filter((item) => {
				const hay = `${item.title} ${item.subtitle ?? ''} ${item.keywords ?? ''} ${item.badge ?? ''}`.toLowerCase();
				return hay.includes(q);
			})
			.slice(0, 18);
	});

	function close() {
		open = false;
		query = '';
		activeIndex = 0;
	}

	function execute(item: PaletteItem) {
		close();
		item.run();
	}

	function groupLabel(group: PaletteItem['group']) {
		if (group === 'page') return $_('cmd.groupPages');
		if (group === 'node') return $_('navigation.nodes');
		if (group === 'user') return $_('navigation.users');
		return $_('cmd.groupActions');
	}

	$effect(() => {
		if (open) {
			activeIndex = 0;
			requestAnimationFrame(() => inputEl?.focus());
		}
	});

	$effect(() => {
		if (activeIndex >= filtered.length) activeIndex = Math.max(0, filtered.length - 1);
	});

	onMount(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				open = !open;
				return;
			}
			if (e.key === 'Escape' && open) {
				e.preventDefault();
				close();
				return;
			}
			const target = e.target as HTMLElement | null;
			const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
			if (e.key === '/' && !typing && !open) {
				e.preventDefault();
				open = true;
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	function onInputKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (filtered.length > 0) activeIndex = (activeIndex + 1) % filtered.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (filtered.length > 0) activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			const item = filtered[activeIndex];
			if (item) execute(item);
		}
	}
</script>

{#if open}
	<div class="hs-cmd-backdrop" role="presentation" onclick={close}>
		<div
			class="hs-cmd-dialog"
			role="dialog"
			aria-modal="true"
			aria-label={$_('cmd.placeholder')}
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={onInputKeydown}
		>
			<div class="hs-cmd-head">
				<span class="hs-cmd-search-icon" aria-hidden="true">⌕</span>
				<input
					bind:this={inputEl}
					type="text"
					class="hs-cmd-input"
					bind:value={query}
					placeholder={$_('cmd.placeholder')}
					autocomplete="off"
					spellcheck="false"
				/>
				<kbd class="hs-kbd">ESC</kbd>
			</div>
			<div class="hs-cmd-list">
				{#if filtered.length === 0}
					<div class="hs-cmd-empty">{$_('common.notFound')}</div>
				{:else}
					{#each filtered as item, i (item.id)}
						<button
							type="button"
							class="hs-cmd-item"
							class:is-active={i === activeIndex}
							onmouseenter={() => activeIndex = i}
							onclick={() => execute(item)}
						>
							<span class="hs-cmd-item-main">
								<span class="hs-cmd-item-title">{item.title}</span>
								{#if item.subtitle}
									<span class="hs-cmd-item-sub">{item.subtitle}</span>
								{/if}
							</span>
							<span class="hs-cmd-item-meta">
								{#if item.badge}
									<span class="hs-cmd-badge">{item.badge}</span>
								{/if}
								<span class="hs-cmd-group">{groupLabel(item.group)}</span>
							</span>
						</button>
					{/each}
				{/if}
			</div>
			<div class="hs-cmd-foot">
				<span><kbd class="hs-kbd">↑↓</kbd> {$_('cmd.hintNavigate')}</span>
				<span><kbd class="hs-kbd">↵</kbd> {$_('cmd.hintSelect')}</span>
				<span><kbd class="hs-kbd">⌘K</kbd> {$_('cmd.hintToggle')}</span>
			</div>
		</div>
	</div>
{/if}
