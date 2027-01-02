<!-- The players of the compared teams, and the bar chart of those the user picks among them -->
<script lang="ts">
	import { applyFilter, isShown } from '#lib/model/chart_filter.ts';
	import { chartOrder, type GameCollection } from '#lib/model/game.ts';
	import { compare, compareExtras, compareSelected } from '#lib/state/views.svelte.ts';
	import type { Player } from '#lib/model/player.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import PlayerPill from './PlayerPill.svelte';
	import PlayerSearch from './PlayerSearch.svelte';
	import StatsChart from './StatsChart.svelte';

	const MAX_PLAYERS = 20;

	export interface PoolGroup {
		/** Id of the team, null for the players added by name */
		teamId: number | null;
		name: string;
		color?: string;
		collections: GameCollection[];
	}

	let { groups }: { groups: PoolGroup[] } = $props();

	// A player of several compared teams is listed once, in the first one
	const unique = $derived.by(() => {
		const seen = new Set<number>();
		return groups.map((group) => ({
			...group,
			collections: group.collections.filter((c) => !seen.has(c.player.id) && seen.add(c.player.id))
		}));
	});
	const players = $derived(unique.flatMap((g) => g.collections.map((c) => c.player)));
	const count = $derived(players.filter((p) => compareSelected.has(p.id)).length);
	const full = $derived(count >= MAX_PLAYERS);
	/** The chart receives the whole pool, so that its filters list every season and tournament */
	const choices = $derived(new Map(players.map((p) => [p.id, compareSelected.has(p.id)])));

	function toggle(id: number) {
		if (!compareSelected.delete(id) && !full) compareSelected.add(id);
	}

	/** Selects the players of a group who played in the period of the chart, as far as there is room */
	function selectGroup(collections: GameCollection[]) {
		let room = MAX_PLAYERS - count;
		for (const filtered of chartOrder(applyFilter(collections, compare.settings)).reverse()) {
			const id = filtered.player.id;
			if (room > 0 && isShown(filtered) && !compareSelected.has(id)) {
				compareSelected.add(id);
				room--;
			}
		}
	}

	function unselect(collections: GameCollection[]) {
		for (const c of collections) compareSelected.delete(c.player.id);
	}

	function addByName(player: Player) {
		// already listed with a team: only selected
		if (!players.some((p) => p.id === player.id)) compareExtras.set(player.id, player);
		if (count < MAX_PLAYERS) compareSelected.add(player.id);
	}

	function remove(id: number) {
		compareExtras.delete(id);
		compareSelected.delete(id);
	}
</script>

<div class="main-div">
	<div class="d-flex flex-wrap align-items-baseline gap-3 mb-2">
		<h5 class="m-0">{t('playerPool')}</h5>
		<span class={['small', full ? 'text-warning-emphasis fw-bold' : 'text-body-secondary']} aria-live="polite">
			{t('selectedCount', { n: count, max: MAX_PLAYERS })}
		</span>
		<button type="button" class="btn btn-quiet btn-sm ms-auto" disabled={!count} onclick={() => compareSelected.clear()}>
			{t('unselectAll')}
		</button>
	</div>
	<p class="text-body-secondary small">{t('poolHelp')}</p>

	{#each unique as group (group.teamId)}
		{#if group.collections.length}
			<div class="d-flex flex-wrap align-items-center gap-2 mt-3 mb-2">
				<h6 class="m-0">{group.name}</h6>
				<button type="button" class="btn btn-link btn-sm" disabled={full} onclick={() => selectGroup(group.collections)}>
					{t('selectAll')}
				</button>
				<button type="button" class="btn btn-link btn-sm" onclick={() => unselect(group.collections)}>{t('unselectAll')}</button>
			</div>
			<div class="d-flex flex-wrap gap-2">
				<!-- same order as on the chart -->
				{#each chartOrder(applyFilter(group.collections, compare.settings)) as { player } (player.id)}
					{const shown = $derived(compareSelected.has(player.id))}
					<PlayerPill
						{player}
						{shown}
						disabled={full && !shown}
						color={group.color}
						ontoggle={() => toggle(player.id)}
						onremove={group.teamId === null ? () => remove(player.id) : undefined}
					/>
				{/each}
			</div>
		{/if}
	{/each}

	<h6 class="mt-4">{t('searchByName')}</h6>
	<PlayerSearch onfound={addByName} />

	{#if players.length}
		<StatsChart {players} {choices} multiple settings={compare.settings} id="compare-chart" />
	{/if}
</div>
