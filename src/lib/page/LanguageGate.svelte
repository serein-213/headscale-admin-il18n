<script lang="ts">
	import { LOCALE_OPTIONS, type SupportedLocale } from '$lib/i18n';

	type LanguageGateProps = {
		onSelect: (language: SupportedLocale) => void | Promise<void>;
		selecting?: boolean;
	};

	let {
		onSelect,
		selecting = false,
	}: LanguageGateProps = $props();
</script>

<div class="hs-lang">
	<div class="hs-lang-card">
		<div class="hs-lang-kicker">Headscale Admin</div>
		<h1>选择语言</h1>
		<p>Language is stored in this browser. You can change it later in Settings. 语言会保存在当前浏览器中，之后可在设置里更改。</p>
		<div class="hs-lang-options">
			{#each LOCALE_OPTIONS as option}
				<button
					type="button"
					disabled={selecting}
					onclick={() => onSelect(option.code)}
				>
					<span>
						<strong>{option.label}</strong>
						<div style="color: var(--hs-muted); font-size: 12px; margin-top: 4px;">{option.description}</div>
					</span>
					<span style="color: var(--hs-muted); font-size: 12px;">{selecting ? '…' : '→'}</span>
				</button>
			{/each}
		</div>
	</div>
</div>
