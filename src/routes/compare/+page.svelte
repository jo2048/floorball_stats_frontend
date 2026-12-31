<script lang="ts">
	import { chart, roundNumber } from '#lib/charts.svelte.ts';
	import TeamSelect from '#lib/components/TeamSelect.svelte';
	import Spinner from '#lib/components/Spinner.svelte';
	import { getTeamPlayers } from '#lib/model/fetch_player_data.ts';
	import { GameCollection } from '#lib/model/game.ts';
	import { Player } from '#lib/model/player.ts';
	import { Season } from '#lib/model/season.ts';
	import { Team } from '#lib/model/team.ts';
	import { compare, comparedTeams } from '#lib/state/views.svelte.ts';
	import { reportError } from '#lib/state/errors.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	const season = Season.getCurrentSeason() ?? Season.getSeasonsSorted()[0];
	const year = 365.25 * 24 * 60 * 60 * 1000;

	function add() {
		const team = Team.getTeamById(compare.teamId);
		const color = team.getColor() || '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
		comparedTeams.set(team.id, { team, color });
	}

	const points = new Map<number, Promise<{ x: number; y: number; name: string }[]>>();

	async function teamPoints(team: Team) {
		const data = await getTeamPlayers(team.id);
		if (!data) {
			reportError(team.getNameFormatted());
			return [];
		}
		const players: Player[] = data.map((e: unknown) => Player.registerPlayer(e));
		return Promise.all(
			players
				.filter((p) => p.getAge() <= 100)
				.map(async (p) => ({
					x: (Date.now() - p.birthdate.getTime()) / year,
					y: (await GameCollection.loadPlayerGameCollection(p)).computeStats().gamesPlayed,
					name: p.getNameFormatted()
				}))
		);
	}

	const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

	const teams = $derived([...comparedTeams.values()]);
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

<div class="main-div container-fluid m-3">
	<h5>{t('searchByTeam')}</h5>
	<div class="row g-2 align-items-end">
		<TeamSelect id="compare" seasonId={season.id} bind:clubId={compare.clubId} bind:teamId={compare.teamId} />
		<div class="col-xl-3">
			<button type="button" class="btn btn-success" disabled={compare.teamId == null || comparedTeams.has(compare.teamId)} onclick={add}>
				{t('addTeam')}
			</button>
		</div>
	</div>

	<div class="d-flex flex-wrap gap-2 m-3 justify-content-center">
		{#each teams as { team, color } (team.id)}
			<span class="badge d-flex align-items-center p-1 pe-2 text-success-emphasis bg-success-subtle border border-success-subtle rounded-pill">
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

	{#await loading}
		<Spinner />
	{:then results}
		<div class="chart-container">
			<div class="m-3">
				<canvas
					{@attach chart(() => ({
						type: 'bubble',
						data: {
							datasets: results.map(({ team, color, list }) => {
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
								x: { title: { display: true, text: t('axisAge') } },
								y: { title: { display: true, text: t('axisGames') } }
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
