<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import { chart, roundNumber } from '#lib/charts.svelte.ts';
	import ComparePool from '#lib/components/ComparePool.svelte';
	import TeamSelect from '#lib/components/TeamSelect.svelte';
	import Spinner from '#lib/components/Spinner.svelte';
	import { getTeamPlayers } from '#lib/model/fetch_player_data.ts';
	import { GameCollection } from '#lib/model/game.ts';
	import { Player } from '#lib/model/player.ts';
	import { Season } from '#lib/model/season.ts';
	import { Team } from '#lib/model/team.ts';
	import { METRICS, metricValue, type MetricKey, type PlayerStats } from '#lib/model/metrics.ts';
	import { compare, compareExtras, comparedTeams } from '#lib/state/views.svelte.ts';
	import { reportError } from '#lib/state/errors.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	const season = Season.getCurrentSeason() ?? Season.getSeasonsSorted()[0];
	compare.settings.seasonId ??= season.id;
	const year = 365.25 * 24 * 60 * 60 * 1000;

	function add() {
		const team = Team.getTeamById(compare.teamId);
		const color = team.getColor() || '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
		comparedTeams.set(team.id, { team, color });
	}

	interface TeamPlayer {
		player: Player;
		name: string;
		age: number;
		games: GameCollection;
	}

	const points = new Map<number, Promise<TeamPlayer[]>>();
	/** Seasons in which the players of each loaded team have games */
	const teamSeasons = new SvelteMap<number, Season[]>();

	async function teamPoints(team: Team) {
		const data = await getTeamPlayers(team.id);
		if (!data) {
			reportError(team.getNameFormatted());
			return [];
		}
		const players: Player[] = data.map((e: unknown) => Player.registerPlayer(e));
		const list = await Promise.all(
			players
				.filter((p) => p.getAge() <= 100)
				.map(async (p) => ({
					player: p,
					name: p.getNameFormatted(),
					age: (Date.now() - p.birthdate.getTime()) / year,
					games: await GameCollection.loadPlayerGameCollection(p)
				}))
		);
		teamSeasons.set(team.id, list.flatMap((p) => [...p.games.getDistinctSeasons()]).filter(Boolean));
		return list;
	}

	// The selected season stays listed, even if no team shown has games in it
	const seasons = $derived.by(() => {
		const found = new Set([...comparedTeams.keys()].flatMap((id) => teamSeasons.get(id) ?? []));
		if (compare.seasonId !== null) found.add(Season.getSeasonById(compare.seasonId)!);
		return Season.sortSeasons([...found]);
	});

	/** Statistics on the selected season, leaving out the players who did not play in it */
	function playerStats(list: TeamPlayer[]): PlayerStats[] {
		const selected = compare.seasonId === null ? null : Season.getSeasonById(compare.seasonId)!;
		return list.flatMap(({ name, age, games }) => {
			const stats = (selected ? games.filterOnSeason(selected) : games).computeStats();
			return selected && stats.gamesPlayed === 0 ? [] : [{ name, age, stats }];
		});
	}

	const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

	const metricKeys = Object.keys(METRICS) as MetricKey[];
	const canDivide = $derived([compare.x, compare.y].some((key) => 'perGame' in METRICS[key]));

	function axisTitle(key: MetricKey) {
		const label = t(METRICS[key].label);
		return compare.ratios && 'perGame' in METRICS[key] ? `${label} (${t('ratios')})` : label;
	}

	/** Position of each player on the chart, without those for which a value cannot be computed */
	function toPoints(list: PlayerStats[]) {
		return list.flatMap((p) => {
			const x = metricValue(compare.x, compare.ratios, p);
			const y = metricValue(compare.y, compare.ratios, p);
			return x === null || y === null ? [] : [{ x, y, name: p.name }];
		});
	}

	const teams = $derived([...comparedTeams.values()]);
	/** Games of the players added to the pool by their name */
	const extras = $derived(Promise.all([...compareExtras.values()].map((p) => GameCollection.loadPlayerGameCollection(p))));

	function poolGroups(results: { team: Team; color: string; list?: TeamPlayer[] }[], others: GameCollection[]) {
		return [
			...results.map(({ team, color, list }) => ({
				teamId: team.id as number | null,
				name: team.getNameFormatted(),
				color,
				collections: (list ?? []).map((p) => p.games)
			})),
			{ teamId: null as number | null, name: t('addedByName'), color: undefined, collections: others }
		];
	}
	const loading = $derived(
		Promise.all(
			teams.map(async ({ team, color }) => {
				if (!points.has(team.id)) points.set(team.id, teamPoints(team));
				// Keep team and points together: `teams` can change while old results are still displayed
				return { team, color, list: await points.get(team.id) };
			})
		)
	);
</script>

<div class="page">
<div class="main-div">
	<h5>{t('searchByTeam')}</h5>
	<div class="row g-2 align-items-end">
		<TeamSelect id="compare" seasonId={season.id} bind:clubId={compare.clubId} bind:teamId={compare.teamId} />
		<div class="col-xl-3">
			<button type="button" class="btn btn-primary" disabled={compare.teamId == null || comparedTeams.has(compare.teamId)} onclick={add}>
				{t('addTeam')}
			</button>
		</div>
	</div>

	<div class="d-flex flex-wrap gap-2 m-3 justify-content-center">
		{#each teams as { team, color } (team.id)}
			<span class="badge d-flex align-items-center p-1 pe-2 text-body border bg-body-tertiary rounded-pill">
				<input
					type="color"
					value={color}
					aria-label={t('teamColor')}
					class="ms-2 p-1 form-control form-control-color team-color-input"
					onchange={(e) => comparedTeams.set(team.id, { team, color: e.currentTarget.value })}
				/>
				<span class="my-2 ms-2">{team.getNameFormatted()}</span>
				<span class="vr mx-2"></span>
				<button type="button" class="btn p-0 border-0 text-reset me-1" aria-label={t('remove')} onclick={() => comparedTeams.delete(team.id)}>
					<i class="bi bi-x-circle-fill h5"></i>
				</button>
			</span>
		{/each}
	</div>

	<div class="d-flex flex-wrap gap-3 align-items-end justify-content-center m-3">
		{#each ['x', 'y'] as const as axis (axis)}
			<div>
				<label class="form-label" for="axis-{axis}">{t(axis === 'x' ? 'axisX' : 'axisY')}</label>
				<select class="form-select" id="axis-{axis}" bind:value={compare[axis]}>
					{#each metricKeys as key (key)}
						<option value={key}>{t(METRICS[key].label)}</option>
					{/each}
				</select>
			</div>
		{/each}
		<div>
			<label class="form-label" for="compare-season">{t('season')}</label>
			<select class="form-select" id="compare-season" bind:value={compare.seasonId}>
				<option value={null}>{t('allSeasons')}</option>
				{#each seasons as s (s.id)}
					<option value={s.id}>{s.getNameFormatted()}</option>
				{/each}
			</select>
		</div>
		<div>
			<input type="checkbox" class="btn-check" id="compare-ratios" bind:checked={compare.ratios} disabled={!canDivide} />
			<label class="btn btn-quiet" for="compare-ratios">{t('ratios')}</label>
		</div>
	</div>

	{#await loading}
		<Spinner />
	{:then results}
		<div class="chart-container">
			<div class="m-3">
				<canvas
					{@attach chart(() => ({
						type: 'bubble',
						data: {
							datasets: results.map(({ team, color, list: players }) => {
								const list = toPoints(playerStats(players));
								const data = list.map((p) => ({ ...p, r: 5 }));
								if (list.length)
									data.push({
										x: average(list.map((p) => p.x)),
										y: average(list.map((p) => p.y)),
										r: 10,
										name: t('average', { team: team.getNameFormatted() })
									});
								return { label: team.getNameFormatted(), data, backgroundColor: color + 'BB' };
							})
						},
						options: {
							scales: {
								x: { title: { display: true, text: axisTitle(compare.x) } },
								y: { title: { display: true, text: axisTitle(compare.y) } }
							},
							plugins: {
								datalabels: { display: false },
								tooltip: {
									callbacks: {
										label: (item: any) => `${item.raw.name} (${roundNumber(item.raw.x)};${roundNumber(item.raw.y)})`
									}
								}
							}
						}
					}))}
				></canvas>
			</div>
		</div>
	{:catch}
		<p class="text-danger">{t('serverError')}</p>
	{/await}
</div>

{#await Promise.all([loading, extras])}
	<Spinner />
{:then [results, others]}
	<ComparePool groups={poolGroups(results, others)} />
{:catch}
	<p class="text-danger">{t('serverError')}</p>
{/await}
</div>
