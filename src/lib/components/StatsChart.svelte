<script lang="ts">
	import type { ChartConfiguration } from 'chart.js/auto';
	import { chart, LABEL_INSIDE, roundNumber } from '#lib/charts.svelte.ts';
	import { COLORS, type StatKey } from '#lib/config.ts';
	import { chartOrder, GameCollection, type Stats } from '#lib/model/game.ts';
	import type { Player } from '#lib/model/player.ts';
	import { Season } from '#lib/model/season.ts';
	import type { ChartSettings } from '#lib/state/views.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Spinner from './Spinner.svelte';

	interface Props {
		players: Player[];
		settings: ChartSettings;
		id: string;
		/** Players left out of the chart by the user */
		hidden?: ReadonlySet<number>;
		/** Title instead of the names of the players */
		heading?: string;
	}

	let { players, settings, id, hidden, heading }: Props = $props();

	// Width of a bar and space between groups under which the chart scrolls, for small screens.
	// With these values, 20 players or seasons with 4 statistics need 1140 px.
	const MIN_BAR_WIDTH = 10;
	const GROUP_SPACING = 14;

	/** True when a bar is too thin for its value to be written horizontally */
	function isNarrow({ chart }: { chart: any }) {
		const bars = (chart.data.labels?.length ?? 0) * chart.data.datasets.length;
		// bars take about 70 % of the width, the rest separates them
		return bars > 0 && (0.7 * chart.chartArea.width) / bars < 16;
	}

	const single = $derived(players.length === 1);
	const title = $derived(
		heading ?? players.slice(0, 3).map((p) => p.getNameFormatted()).join(', ') + (players.length > 3 ? ', ...' : '')
	);
	const loading = $derived(Promise.all(players.map((p) => GameCollection.loadPlayerGameCollection(p))));

	const values: Record<StatKey, (s: Stats) => number> = {
		gamesPlayed: (s) => s.gamesPlayed,
		goals: (s) => s.goals,
		assists: (s) => s.assists,
		faults: (s) => s.faults,
		won: (s) => s.won,
		lost: (s) => s.lost,
		tie: (s) => s.tie,
		goalsNotInvolved: (s) => s.goalsByTeam - s.goals - s.assists
	};
	const statKeys = ['gamesPlayed', 'goals', 'assists', 'faults'] as const;

	function seasonsOf(collections: GameCollection[]) {
		const seasons = collections.flatMap((c) => [...c.getDistinctSeasons()]);
		return Season.sortSeasons([...new Set(seasons)].filter(Boolean));
	}

	/** Seasons with games, plus the selected one: it stays listed even without any game yet */
	function seasonOptions(collections: GameCollection[]) {
		const seasons = new Set(seasonsOf(collections));
		const selected = settings.seasonId === null ? undefined : Season.getSeasonById(settings.seasonId);
		if (selected) seasons.add(selected);
		return Season.sortSeasons([...seasons]);
	}

	function rows(collections: GameCollection[]): { label: any; stats: Stats }[] {
		if (single) {
			const groups = [...collections[0].groupGamesBy(settings.grouping).entries()];
			const start = (key: any): number => (key.season ?? key).startDate.getTime();
			return groups
				.sort(([a], [b]) => start(a) - start(b))
				.map(([key, games]) => ({
					label: key.getNameFormatted(),
					stats: new GameCollection(players[0], games).computeStats()
				}));
		}
		const season = settings.filterSeason
			? (seasonOptions(collections).find((s) => s.id === settings.seasonId) ?? seasonsOf(collections)[0])
			: null;
		const shown = collections.filter((c) => !hidden?.has(c.player.id));
		return chartOrder(season ? shown.map((c) => c.filterOnSeason(season)) : shown)
			.map((c) => ({ label: c.player.getNameFormatted(), stats: c.computeStats() }));
	}

	function config(collections: GameCollection[]): ChartConfiguration<any> {
		const stacked = settings.mode === 'wonTieLost';
		const shown: StatKey[] = stacked ? ['lost', 'tie', 'won'] : statKeys.filter((k) => settings.shown[k]);
		const data = rows(collections);
		const value = (key: StatKey, s: Stats) =>
			!settings.ratios ? values[key](s) : s.gamesPlayed === 0 ? 0 : values[key](s) / s.gamesPlayed;
		return {
			type: 'bar',
			data: {
				labels: data.map((r) => r.label),
				datasets: shown.map((key) => ({
					label: t(key),
					backgroundColor: COLORS[key],
					data: data.map((r) => value(key, r.stats))
				}))
			},
			options: {
				responsive: true,
				// The height is set by the container, so that wide charts do not grow taller
				maintainAspectRatio: false,
				scales: {
					// autoSkip off: every player or season keeps its name
					x: { stacked, ticks: { autoSkip: false, font: { weight: 'bold' } } },
					// room above the highest bar for its value
					y: { stacked, beginAtZero: true, grace: stacked ? 0 : '10%' }
				},
				plugins: {
					title: { display: true, text: title },
					datalabels: {
						formatter: (v: number) => (v === 0 ? '' : roundNumber(v).toString()),
						// hides the values which would overlap
						display: true,
						...(stacked
							? LABEL_INSIDE
							: {
									anchor: 'end',
									align: 'top',
									offset: 0,
									// vertical values on thin bars, so that none is hidden
									rotation: (context: any) => (isNarrow(context) ? -90 : 0),
									padding: (context: any) => (isNarrow(context) ? 0 : 4),
									// font: (context: any) => ({ weight: 'bold' as const, size: isNarrow(context) ? 11 : 13 })
								})
					}
				}
			}
		};
	}

	/** Width under which bars get too thin: past it, the chart scrolls horizontally */
	function minWidth({ data }: ChartConfiguration<any>) {
		const barsPerGroup = settings.mode === 'wonTieLost' ? 1 : data.datasets.length;
		return 60 + (data.labels?.length ?? 0) * (barsPerGroup * MIN_BAR_WIDTH + GROUP_SPACING);
	}

	function toggleSeasonFilter(collections: GameCollection[]) {
		settings.seasonId ??= seasonsOf(collections)[0]?.id ?? null;
	}
</script>

<div class="d-flex flex-wrap gap-2 m-3">
	<div class="btn-group" role="group">
		<input type="radio" class="btn-check" id="{id}-stats" value="stats" bind:group={settings.mode} />
		<label class="btn btn-quiet" for="{id}-stats">{t('stats')}</label>
		<input type="radio" class="btn-check" id="{id}-wtl" value="wonTieLost" bind:group={settings.mode} />
		<label class="btn btn-quiet" for="{id}-wtl">{t('wonTieLost')}</label>
	</div>
	<div class="btn-group" role="group">
		<input type="checkbox" class="btn-check" id="{id}-ratios" bind:checked={settings.ratios} />
		<label class="btn btn-quiet" for="{id}-ratios">{t('ratios')}</label>
	</div>
	{#if settings.mode === 'stats'}
		<div class="btn-group flex-wrap d-lg-none" role="group">
			{#each statKeys as key (key)}
				<input type="checkbox" class="btn-check" id="{id}-{key}" bind:checked={settings.shown[key]} />
				<label class="btn btn-quiet" for="{id}-{key}">{t(key)}</label>
			{/each}
		</div>
	{/if}
	{#if single}
		<div class="btn-group" role="group">
			<input type="radio" class="btn-check" id="{id}-season" value="SEASON" bind:group={settings.grouping} />
			<label class="btn btn-quiet" for="{id}-season">{t('groupSeason')}</label>
			<input type="radio" class="btn-check" id="{id}-tournament" value="TOURNAMENT" bind:group={settings.grouping} />
			<label class="btn btn-quiet" for="{id}-tournament">{t('groupTournament')}</label>
		</div>
	{/if}
	{#if !single}
		{#await loading then collections}
			<div class="d-flex gap-2">
				<input
					type="checkbox"
					class="btn-check"
					id="{id}-filter"
					bind:checked={settings.filterSeason}
					onchange={() => toggleSeasonFilter(collections)}
				/>
				<label class="btn btn-quiet" for="{id}-filter">{t('filterSeason')}</label>
				{#if settings.filterSeason}
					<select class="form-select w-auto" bind:value={settings.seasonId}>
						{#each seasonOptions(collections) as season (season.id)}
							<option value={season.id}>{season.getNameFormatted()}</option>
						{/each}
					</select>
				{/if}
			</div>
		{/await}
	{/if}
</div>

{#await loading}
	<Spinner />
{:then collections}
	<div class="chart-scroll p-2">
		<div class="chart-box" style:min-width="{minWidth(config(collections))}px">
			<canvas {@attach chart(() => config(collections))}></canvas>
		</div>
	</div>
{/await}
