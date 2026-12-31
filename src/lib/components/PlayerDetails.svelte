<script lang="ts">
	import { chart, doughnut, roundNumber } from '#lib/charts.svelte.ts';
	import { COLORS } from '#lib/config.ts';
	import { getGamePlayersFilteredByTeam } from '#lib/model/fetch_player_data.ts';
	import { GameCollection } from '#lib/model/game.ts';
	import { Player } from '#lib/model/player.ts';
	import { detail } from '#lib/state/views.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Spinner from './Spinner.svelte';
	import StatsChart from './StatsChart.svelte';

	let { player }: { player: Player } = $props();

	const loading = $derived(GameCollection.loadPlayerGameCollection(player));

	async function teammates(collection: GameCollection) {
		const threshold = Math.round(collection.computeStats().gamesPlayed * 0.2);
		const perGame = await Promise.all(collection.games.map((g) => getGamePlayersFilteredByTeam(g.id, player.id)));
		const count = new Map<number, number>();
		for (const id of perGame.flat()) count.set(id, (count.get(id) ?? 0) + 1);
		return Promise.all(
			[...count]
				.filter(([id, n]) => id !== player.id && n > threshold)
				.map(async ([id, n]) => ({ name: (await Player.getPlayerById(id)).name, games: n }))
		);
	}

	const percent = (part: number, total: number) => roundNumber(total ? (100 * part) / total : 0);
</script>

{#await loading}
	<Spinner />
{:then collection}
	{const stats = $derived(collection.computeStats())}
	{const halls = $derived(collection.getSportHallsCount())}
	<div class="row m-2 g-2">
		<div class="col-sm-6 col-lg-4">
			<div class="lighter d-flex justify-content-center p-3">
				<canvas
					{@attach chart(() =>
						doughnut(
							[t('won'), t('tie'), t('lost')],
							[stats.won, stats.tie, stats.lost],
							t('gamesWon', { n: percent(stats.won, stats.gamesPlayed) }),
							[COLORS.won, COLORS.tie, COLORS.lost]
						)
					)}
				></canvas>
			</div>
		</div>
		<div class="col-4 d-none d-lg-block">
			<div class="lighter d-flex justify-content-center p-3">
				<canvas
					{@attach chart(() =>
						doughnut(
							[t('goals'), t('assists'), t('goalsNotInvolved')],
							[stats.goals, stats.assists, stats.goalsByTeam - stats.goals - stats.assists],
							t('involvement', { n: roundNumber(stats.goalsInvolvementRate * 100) }),
							[COLORS.goals, COLORS.assists, COLORS.goalsNotInvolved]
						)
					)}
				></canvas>
			</div>
		</div>
		<div class="col-sm-6 col-lg-4">
			<div class="lighter d-flex justify-content-center p-3">
				<canvas
					{@attach chart(() => doughnut([...halls.keys()], [...halls.values()], t('sporthalls'), undefined, false))}
				></canvas>
			</div>
		</div>
	</div>
	<div class="row m-2 mt-3">
		<div class="col-12">
			<div class="lighter p-2">
				{#await teammates(collection)}
					<Spinner />
				{:then mates}
					<div class="teammates-chart">
						<canvas
							{@attach chart(() => ({
								type: 'polarArea',
								data: { labels: mates.map((m) => m.name), datasets: [{ data: mates.map((m) => m.games) }] },
								options: {
									responsive: true,
									maintainAspectRatio: false,
									plugins: { title: { display: true, text: t('teammates') } },
									scales: { r: { pointLabels: { display: true, centerPointLabels: true, font: { size: 18 } } } }
								}
							}))}
						></canvas>
					</div>
				{:catch}
					<p class="text-danger">{t('serverErrorDetail', { subject: t('teammates') })}</p>
				{/await}
			</div>
		</div>
	</div>
	<div class="row m-2 mt-3">
		<div class="col-12">
			<div class="lighter p-2">
				<StatsChart players={[player]} settings={detail.settings} id="detail" />
			</div>
		</div>
	</div>
{:catch}
	<p class="text-danger">{t('serverErrorDetail', { subject: player.name })}</p>
{/await}

<style>
	.teammates-chart {
		height: 600px;
	}
</style>
