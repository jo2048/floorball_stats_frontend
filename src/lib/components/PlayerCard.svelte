<script lang="ts">
	import { ClubRegistry } from '#lib/model/club.ts';
	import type { Player } from '#lib/model/player.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	// The card toggles a selection and has a link to the player page next to the name
	let { player, selected, onclick }: { player: Player; selected: boolean; onclick: () => void } = $props();

	const club = $derived(ClubRegistry.getClubById(player.currentClubId));
	const href = $derived(`/players/${player.id}`);
	const cardClass = $derived(['card player-card', { selected }]);
</script>

{#snippet badges()}
	<span class="badge d-table px-3 py-2 mb-2 border rounded-pill bg-body-tertiary text-body">
		{player.getAge() > 100 ? t('ageUnknown') : t('age', { n: player.getAge() })}
	</span>
	{#if club}
		<span class="badge d-table px-3 py-2 border rounded-pill bg-body-tertiary text-body">{club.name}</span>
	{/if}
{/snippet}

<div class={[cardClass, 'scale-on-hover']}>
	<div class="card-body p-3">
		<div class="d-flex align-items-center justify-content-between gap-2 mb-3">
			<!-- stretched-link makes the whole card clickable for the selection -->
			<button type="button" class="card-title h4 m-0 p-0 border-0 bg-transparent text-start stretched-link" aria-pressed={selected} {onclick}>
				{player.getNameFormatted()}
			</button>
			<!-- z-2 keeps the link above the stretched button -->
			<a
				{href}
				class="btn btn-quiet btn-sm position-relative z-2"
				title={t('viewDetails', { name: player.getNameFormatted() })}
				aria-label={t('viewDetails', { name: player.getNameFormatted() })}
			>
				<i class="bi bi-box-arrow-up-right"></i>
			</a>
		</div>
		{@render badges()}
	</div>
</div>
