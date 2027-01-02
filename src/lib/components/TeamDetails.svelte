<script lang="ts">
	import { untrack } from 'svelte';
	import { LABEL_INSIDE, roundNumber } from '#lib/charts.svelte.ts';
	import { PALETTE } from '#lib/config.ts';
	import { ClubRegistry } from '#lib/model/club.ts';
	import { chartOrder, GameCollection } from '#lib/model/game.ts';
	import { Season } from '#lib/model/season.ts';
	import { byOpponent, byPeriod, isHome, opponentName, record, teamGames } from '#lib/model/team_stats.ts';
	import { hiddenTeamPlayers, listViews, teamView } from '#lib/state/views.svelte.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import RankedBars from './RankedBars.svelte';
	import StatsChart from './StatsChart.svelte';

	const MAX_SCORERS = 8;
	const FORM_LENGTH = 5;

	interface Props {
		teamId: number;
		name: string;
		clubId: number | null;
		season: Season;
		/** All the games of the players listed for the team */
		collections: GameCollection[];
	}

	let { teamId, name, clubId, season, collections }: Props = $props();

	/** The games a player played for this team, in any season */
	const forTeam = (collection: GameCollection) =>
		new GameCollection(
			collection.player,
			collection.games.filter((g) => g.isPlayed && g.playerTeamId === teamId)
		);

	const allSeasons = $derived(collections.map(forTeam));
	const filtered = $derived(allSeasons.map((c) => c.filterOnSeason(season)));
	// The chart is the one of the home view: it counts all the games of the players, for any team
	const players = $derived(collections.map((c) => c.player));

	// Another team or season: back to the default, which is the chart of that season with everybody
	untrack(() => {
		const key = `${teamId}-${season.id}`;
		if (teamView.chartKey === key) return;
		teamView.chartKey = key;
		teamView.settings.filterSeason = true;
		teamView.settings.seasonId = season.id;
		hiddenTeamPlayers.clear();
	});

	/** The players in the order of the chart, including those taken out of it */
	const pills = $derived.by(() => {
		const { filterSeason, seasonId } = teamView.settings;
		const chartSeason = filterSeason && seasonId !== null ? Season.getSeasonById(seasonId) : undefined;
		return chartOrder(chartSeason ? collections.map((c) => c.filterOnSeason(chartSeason)) : collections).map((c) => c.player);
	});

	function toggle(id: number) {
		if (!hiddenTeamPlayers.delete(id)) hiddenTeamPlayers.add(id);
	}
	const games = $derived(teamGames(filtered, teamId));
	const total = $derived(record(games));
	const club = $derived(clubId === null ? null : ClubRegistry.getClubById(clubId));

	const average = (value: number) => t('perGame', { n: roundNumber(value / total.games) });
	const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

	const OUTCOMES = {
		WON: { label: 'wonShort', title: 'won', css: 'text-bg-success' },
		TIE: { label: 'tieShort', title: 'tie', css: 'text-bg-secondary' },
		LOST: { label: 'lostShort', title: 'lost', css: 'text-bg-danger' }
	} as const;

	/** Goals of the most frequent scorers. The rest covers the other players, including those who left the team. */
	const scorers = $derived.by(() => {
		const all = filtered
			.map((c) => ({ label: c.player.name, value: c.getGoalsCount(), href: `/players/${c.player.id}` }))
			.filter((s) => s.value > 0)
			.sort((a, b) => b.value - a.value);
		const rows: { label: string; value: number; href?: string; muted?: boolean }[] = all.slice(0, MAX_SCORERS);
		const others = total.goalsFor - rows.reduce((sum, s) => sum + s.value, 0);
		if (others > 0) rows.push({ label: t('otherPlayers'), value: others, muted: true });
		return rows.map((row) => ({ ...row, note: `${Math.round((100 * row.value) / total.goalsFor)} %` }));
	});

	const scorersChart = () => ({
		type: 'pie' as const,
		data: {
			labels: scorers.map((s) => `${s.label} (${s.note})`),
			datasets: [{ data: scorers.map((s) => s.value), backgroundColor: scorers.map((s, i) => (s.muted ? '#8b95a7' : PALETTE[i % (PALETTE.length - 1)])) }]
		},
		options: {
			responsive: true,
			maintainAspectRatio: false,
			plugins: {
				legend: { position: 'right' as const },
				datalabels: {
					...LABEL_INSIDE,
					// goals and share of the team's goals; hidden on slices too small for it
					display: 'auto' as const,
					formatter: (value: number, context: any) => `${value} · ${scorers[context.dataIndex].note}`
				}
			}
		}
	});
</script>

<div class="mb-3">
	<h1 class="h3 fw-bold m-0">{name}</h1>
	<div class="text-body-secondary">{club ? `${club.name} · ` : ''}{season.getNameFormatted()}</div>
</div>

{#if !games.length}
	<div class="main-div">
		<p class="m-0">{t('noTeamGames')}</p>
	</div>
{:else}
	<div class="row g-3 mb-3">
		{#snippet tile(label: string, value: string | number, note: string)}
			<div class="col-6 col-lg-3">
				<div class="main-div h-100 mb-0">
					<div class="text-body-secondary small">{label}</div>
					<div class="tile-value">{value}</div>
					<div class="text-body-secondary small">{note}</div>
				</div>
			</div>
		{/snippet}
		{@render tile(t('gamesPlayed'), total.games, t('record', { won: total.won, tie: total.tie, lost: total.lost }))}
		{@render tile(t('goalsFor'), total.goalsFor, average(total.goalsFor))}
		{@render tile(t('goalsAgainst'), total.goalsAgainst, average(total.goalsAgainst))}
		{@render tile(t('goalDifference'), signed(total.goalsFor - total.goalsAgainst), t('gamesWon', { n: Math.round((100 * total.won) / total.games) }))}
	</div>

	<div class="main-div d-flex align-items-center flex-wrap gap-2">
		<h5 class="m-0 me-2">{t('form', { n: Math.min(FORM_LENGTH, games.length) })}</h5>
		<!-- oldest on the left -->
		{#each games.slice(0, FORM_LENGTH).reverse() as game (game.id)}
			{const outcome = $derived(OUTCOMES[game.isWon()])}
			<span class={['badge form-badge', outcome.css]} title="{opponentName(game)} {game.getGoalsByTeam()}–{game.getGoalsConceded()}">
				{t(outcome.label)}
			</span>
		{/each}
	</div>

{/if}

{#if players.length}
	<div class="main-div">
		<h5>{t('teamPlayers')}</h5>
		<StatsChart {players} hidden={hiddenTeamPlayers} heading={name} settings={teamView.settings} id="team-chart" />
		<!-- The name adds or removes the player from the chart, the icon opens the player page -->
		<div class="d-flex flex-wrap gap-2 mt-2">
			{#each pills as player (player.id)}
				{const shown = $derived(!hiddenTeamPlayers.has(player.id))}
				<div class="btn-group" role="group" aria-label={player.name}>
					<button type="button" class={['btn btn-quiet btn-sm rounded-start-pill ps-3', { active: shown }]} aria-pressed={shown} onclick={() => toggle(player.id)}>
						{player.name}
					</button>
					<a
						class="btn btn-quiet btn-sm rounded-end-pill"
						href="/players/{player.id}"
						title={t('viewDetails', { name: player.name })}
						aria-label={t('viewDetails', { name: player.name })}
					>
						<i class="bi bi-box-arrow-up-right"></i>
					</a>
				</div>
			{/each}
		</div>
	</div>
{/if}

{#if games.length}
	<div class="row g-3 mb-3">
		<div class="col-lg-6">
			<RankedBars id="team-goals" title={t('goalsByPlayer')} rows={scorers} config={scorersChart} bind:view={listViews.teamGoals} />
		</div>
		<div class="col-lg-6 d-flex flex-column gap-3">
			<section class="main-div mb-0">
				<h5>{t('goalsByPeriod')}</h5>
				<table class="table table-sm m-0 text-end">
					<thead>
						<tr>
							<th></th>
							<th title={t('won')}>{t('wonShort')}</th>
							<th title={t('tie')}>{t('tieShort')}</th>
							<th title={t('lost')}>{t('lostShort')}</th>
							<th>{t('goalsFor')}</th>
							<th>{t('goalsAgainst')}</th>
							<th>{t('goalDifference')}</th>
						</tr>
					</thead>
					<tbody>
						{#each byPeriod(games) as period (period.index)}
							<tr>
								<th class="text-start">{period.index < 3 ? t('period', { n: period.index + 1 }) : t('overtime')}</th>
								<td>{period.won}</td>
								<td>{period.tie}</td>
								<td>{period.lost}</td>
								<td>{period.goalsFor}</td>
								<td>{period.goalsAgainst}</td>
								<td>{signed(period.goalsFor - period.goalsAgainst)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>
			<section class="main-div mb-0">
				<h5>{t('homeAway')}</h5>
				{@render records([
					{ id: 1, name: t('atHome'), ...record(games.filter(isHome)) },
					{ id: 2, name: t('away'), ...record(games.filter((g) => !isHome(g))) }
				], '')}
			</section>
		</div>
	</div>

	

	<section class="main-div">
		<h5>{t('opponents')}</h5>
		{@render records(byOpponent(games), t('opponent'))}
	</section>

	<section class="main-div">
		<h5>{t('results')}</h5>
		<div class="table-responsive">
			<table class="table table-sm align-middle m-0">
				<thead>
					<tr>
						<th>{t('date')}</th>
						<th>{t('opponent')}</th>
						<th></th>
						<th class="text-center">{t('score')}</th>
						<th></th>
						<th>{t('competition')}</th>
					</tr>
				</thead>
				<tbody>
					{#each games as game (game.id)}
						{const outcome = $derived(OUTCOMES[game.isWon()])}
						<tr>
							<td>{game.date.toLocaleDateString(i18n.locale)}</td>
							<td>{opponentName(game)}</td>
							<td class="text-body-secondary">{t(isHome(game) ? 'atHome' : 'away')}</td>
							<!-- the goals of the team come first -->
							<td class="text-center">{game.getGoalsByTeam()}–{game.getGoalsConceded()}</td>
							<td><span class={['badge form-badge', outcome.css]} title={t(outcome.title)}>{t(outcome.label)}</span></td>
							<td class="text-body-secondary">{game.tournament.getNameFormatted()[1]}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<p class="text-body-secondary small">{t('teamGamesNote')}</p>
{/if}

{#snippet records(rows: (ReturnType<typeof record> & { id: number; name: string })[], heading: string)}
	<div class="table-responsive">
		<table class="table table-sm m-0 text-end">
			<thead>
				<tr>
					<th class="text-start">{heading}</th>
					<th title={t('gamesPlayed')}>{t('playedShort')}</th>
					<th title={t('won')}>{t('wonShort')}</th>
					<th title={t('tie')}>{t('tieShort')}</th>
					<th title={t('lost')}>{t('lostShort')}</th>
					<th>{t('goalsFor')}</th>
					<th>{t('goalsAgainst')}</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.id)}
					<tr>
						<th class="text-start fw-normal">{row.name}</th>
						<td>{row.games}</td>
						<td>{row.won}</td>
						<td>{row.tie}</td>
						<td>{row.lost}</td>
						<td>{row.goalsFor}</td>
						<td>{row.goalsAgainst}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<style>
	.tile-value {
		font-size: 2.25rem;
		font-weight: 700;
	}

	.form-badge {
		min-width: 1.9rem;
		font-size: 0.85rem;
	}

	/* Bootstrap gives tables the page background */
	.table {
		--bs-table-bg: transparent;
	}
</style>
