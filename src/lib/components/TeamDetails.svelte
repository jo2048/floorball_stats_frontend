<script lang="ts">
	import { untrack } from 'svelte';
	import { LABEL_INSIDE, roundNumber } from '#lib/charts.svelte.ts';
	import { PALETTE } from '#lib/config.ts';
	import { ClubRegistry, getClubLogo } from '#lib/model/club.ts';
	import { applyFilter, isShown } from '#lib/model/chart_filter.ts';
	import { chartOrder, GameCollection } from '#lib/model/game.ts';
	import type { Season } from '#lib/model/season.ts';
	import { byOpponent, byPeriod, isHome, opponentId, opponentName, record, teamGames } from '#lib/model/team_stats.ts';
	import { listViews, teamChartChoices, teamView } from '#lib/state/views.svelte.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import RankedBars from './RankedBars.svelte';
	import StatsChart from './StatsChart.svelte';

	const MAX_SLICES = 8;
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

	// Another team or season: back to the default, the chart of the tournament the team is playing
	untrack(() => {
		const key = `${teamId}-${season.id}`;
		if (teamView.chartKey === key) return;
		teamView.chartKey = key;
		// the most recent game of the team in this season; a player may also play for another team
		const latest = teamGames(filtered, teamId).find((g) => Number(g.tournament.id) >= 0);
		teamView.settings.filter = latest ? 'tournament' : 'season';
		teamView.settings.tournamentId = latest ? Number(latest.tournament.id) : null;
		teamView.settings.seasonId = season.id;
		teamChartChoices.clear();
	});

	/** All the players in the order of the chart, and whether they are on it */
	const pills = $derived(
		chartOrder(applyFilter(collections, teamView.settings)).map((c) => ({
			player: c.player,
			shown: isShown(c, teamChartChoices)
		}))
	);

	const games = $derived(teamGames(filtered, teamId));
	const total = $derived(record(games));
	const club = $derived(clubId === null ? null : ClubRegistry.getClubById(clubId));

	const logo = $derived(getClubLogo(club));
	const teamUrl = (id: number) => `/teams/${id}?season=${season.id}`;

	const average = (value: number) => t('perGame', { n: roundNumber(value / total.games) });
	const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

	const OUTCOMES = {
		WON: { label: 'wonShort', title: 'won', css: 'text-bg-success' },
		TIE: { label: 'tieShort', title: 'tie', css: 'text-bg-secondary' },
		LOST: { label: 'lostShort', title: 'lost', css: 'text-bg-danger' }
	} as const;

	/** Share of each of the players with the most of a statistic. The last row covers the rest of the total. */
	function shares(value: (c: GameCollection) => number, sum: number, max = Infinity) {
		const all = filtered
			.map((c) => ({ label: c.player.name, value: value(c), href: `/players/${c.player.id}` }))
			.filter((s) => s.value > 0)
			.sort((a, b) => b.value - a.value);
		const rows: { label: string; value: number; href?: string; muted?: boolean }[] = all.slice(0, max);
		const others = sum - rows.reduce((total, s) => total + s.value, 0);
		if (others > 0) rows.push({ label: t('otherPlayers'), value: others, muted: true });
		return rows.map((row) => ({ ...row, note: `${Math.round((100 * row.value) / sum)} %` }));
	}

	const goals = (c: GameCollection) => c.getGoalsCount();
	const assists = (c: GameCollection) => c.getAssistsCount();
	const totalAssists = $derived(filtered.reduce((sum, c) => sum + assists(c), 0));

	// for the lists: every player
	const scorers = $derived(shares(goals, total.goalsFor));
	const assistants = $derived(shares(assists, totalAssists));

	const pieChart = (rows: ReturnType<typeof shares>) => ({
		type: 'pie' as const,
		data: {
			labels: rows.map((s) => `${s.label} (${s.note})`),
			datasets: [{ data: rows.map((s) => s.value), backgroundColor: rows.map((s, i) => (s.muted ? '#8b95a7' : PALETTE[i % (PALETTE.length - 1)])) }]
		},
		options: {
			responsive: true,
			maintainAspectRatio: false,
			plugins: {
				legend: { position: 'right' as const },
				datalabels: {
					...LABEL_INSIDE,
					// value and share of the total; hidden on slices too small for it
					display: 'auto' as const,
					formatter: (value: number, context: any) => `${value} · ${rows[context.dataIndex].note}`
				}
			}
		}
	});
	const scorersChart = () => pieChart(shares(goals, total.goalsFor, MAX_SLICES));
	const assistantsChart = () => pieChart(shares(assists, totalAssists, MAX_SLICES));
</script>

<div class="mb-3 d-flex align-items-center gap-3">
	{#if logo}
		<img class="club-logo" src={logo} alt="" />
	{/if}
	<div>
		<h1 class="h3 fw-bold m-0">{name}</h1>
		<div class="text-body-secondary">{club ? `${club.name} · ` : ''}{season.getNameFormatted()}</div>
	</div>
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
		<StatsChart {players} choices={teamChartChoices} settings={teamView.settings} id="team-chart" />
		<!-- The name adds or removes the player from the chart, the icon opens the player page -->
		<div class="d-flex flex-wrap gap-2 mt-2">
			{#each pills as { player, shown } (player.id)}
				<div class="btn-group" role="group" aria-label={player.name}>
					<button type="button" class={['btn btn-quiet btn-sm rounded-start-pill ps-3', { active: shown }]} aria-pressed={shown} onclick={() => teamChartChoices.set(player.id, !shown)}>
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
		<div class="col-lg-6">
			<RankedBars id="team-assists" title={t('assistsByPlayer')} rows={assistants} config={assistantsChart} bind:view={listViews.teamAssists} />
		</div>
	</div>

	<div class="row g-3 mb-3">
		<div class="col-lg-6">
			<section class="main-div h-100 mb-0">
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
		</div>
		<div class="col-lg-6">
			<section class="main-div h-100 mb-0">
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
		{@render records(byOpponent(games).map((o) => ({ ...o, href: teamUrl(o.id) })), t('opponent'))}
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
							<td><a href={teamUrl(opponentId(game))}>{opponentName(game)}</a></td>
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

{#snippet records(rows: (ReturnType<typeof record> & { id: number; name: string; href?: string })[], heading: string)}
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
						<th class="text-start fw-normal">
							{#if row.href}<a href={row.href}>{row.name}</a>{:else}{row.name}{/if}
						</th>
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

	.club-logo {
		width: 64px;
		height: 64px;
		object-fit: contain;
		/* many logos are drawn for a white page */
		background: #fff;
		border-radius: 8px;
		padding: 4px;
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
