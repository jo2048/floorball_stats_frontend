<script lang="ts">
	import { ClubRegistry } from '#lib/model/club.ts';
	import type { Player } from '#lib/model/player.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { player, selected, onclick }: { player: Player; selected: boolean; onclick: () => void } = $props();

	const club = $derived(ClubRegistry.getClubById(player.currentClubId));
</script>

<button
	type="button"
	class={['card rounded-5 scale-on-hover text-start', selected ? 'bg-success-subtle' : 'bg-secondary-subtle']}
	aria-pressed={selected}
	{onclick}
>
	<span class="card-body p-3 d-block">
		<span class="card-title h4 mb-3 d-block">{player.getNameFormatted()}</span>
		<span class="badge d-table px-3 py-2 mb-2 text-secondary-emphasis border rounded-pill bg-warning-subtle">
			{player.getAge() > 100 ? t('ageUnknown') : t('age', { n: player.getAge() })}
		</span>
		{#if club}
			<span class="badge d-table px-3 py-2 text-secondary-emphasis border rounded-pill bg-warning-subtle">{club.name}</span>
		{/if}
	</span>
</button>
