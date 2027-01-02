<script lang="ts">
	import { LABEL_INSIDE, roundNumber } from '#lib/charts.svelte.ts';
	import { PALETTE } from '#lib/config.ts';
	import { ClubRegistry, getClubLogo } from '#lib/model/club.ts';
	import { getGamePlayersFilteredByTeam } from '#lib/model/fetch_player_data.ts';
	import { GameCollection } from '#lib/model/game.ts';
	import { Player } from '#lib/model/player.ts';
	import { isGoalkeeper, shirtNumber, teamHistory } from '#lib/model/player_history.ts';
	import { Season } from '#lib/model/season.ts';
	import { compareExtras, compareSelected, detail, listViews } from '#lib/state/views.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import GoalInvolvement from './GoalInvolvement.svelte';
	import RankedBars from './RankedBars.svelte';
	import Spinner from './Spinner.svelte';
	import StatsChart from './StatsChart.svelte';
	import TeamHistory from './TeamHistory.svelte';

	const MAX_TEAMMATES = 8;
	const MAX_HALLS = 6;
	const MAX_COMPARED = 20;

	let { player }: { player: Player } = $props();

	const loading = $derived(GameCollection.loadPlayerGameCollection(player));

	/** Games, shirt number, position and current club. The clubs are loaded here: nothing else may have done it yet */
	async function profile(games: Promise<GameCollection>) {
		const collection = await games;
		const spells = teamHistory(collection.games);
		const seasons = new Set([Season.getCurrentSeason()?.id, spells[0]?.season?.id]);
		await Promise.all([...seasons].filter((id) => id !== undefined && id >= 0).map((id) => Season.getClubsBySeason(id!)));
		// without a club in the player record, the one of the latest game
		const clubId = player.currentClubId || (spells[0]?.clubId ?? null);
		return {
			spells,
			club: clubId === null ? null : ClubRegistry.getClubById(clubId),
			number: shirtNumber(collection.games, clubId),
			goalkeeper: isGoalkeeper(collection.games)
		};
	}
	const details = $derived(profile(loading));
	const age = $derived(player.getAge() > 100 ? t('ageUnknown') : t('age', { n: player.getAge() }));
	const initials = $derived(
		player
			.getNameFormatted()
			.split(/\s+/)
			.map((word) => word[0])
			.slice(0, 2)
			.join('')
	);

	const compared = $derived(compareExtras.has(player.id) || compareSelected.has(player.id));

	/** Puts the player in the pool of the compare view, and on its chart if there is room */
	function addToComparison() {
		compareExtras.set(player.id, player);
		if (compareSelected.size < MAX_COMPARED) compareSelected.add(player.id);
	}

	/** The teammates present in more than 20 % of the games, most frequent first */
	async function teammates(collection: GameCollection) {
		const threshold = Math.round(collection.computeStats().gamesPlayed * 0.2);
		const perGame = await Promise.all(collection.games.map((g) => getGamePlayersFilteredByTeam(g, player.id)));
		const count = new Map<number, number>();
		const missing = perGame.filter((ids) => ids === null).length;
		for (const id of perGame.flatMap((ids) => ids ?? [])) count.set(id, (count.get(id) ?? 0) + 1);
		const top = [...count]
			.filter(([id, n]) => id !== player.id && n > threshold)
			.sort(([, a], [, b]) => b - a);
		const mates = await Promise.all(
			top.map(async ([id, n]) => ({ label: (await Player.getPlayerById(id)).name, value: n, href: `/players/${id}` }))
		);
		return { mates, missing };
	}

	type Mate = Awaited<ReturnType<typeof teammates>>['mates'][number];

	const teammatesChart = (mates: Mate[]) => ({
		type: 'polarArea' as const,
		data: { labels: mates.map((m) => m.label), datasets: [{ data: mates.map((m) => m.value), backgroundColor: mates.map((_, i) => `${PALETTE[i % PALETTE.length]}b3`) }] },
		options: {
			responsive: true,
			maintainAspectRatio: false,
			plugins: { datalabels: LABEL_INSIDE },
			scales: { r: { ticks: { z: 1, backdropColor: 'transparent' }, pointLabels: { display: true, centerPointLabels: true, font: { size: 16 } } } }
		}
	});

	function hallsChart(collection: GameCollection) {
		const halls = collection.getSportHallsCount();
		return {
			type: 'doughnut' as const,
			data: { labels: [...halls.keys()], datasets: [{ data: [...halls.values()], backgroundColor: [...halls.keys()].map((_, i) => PALETTE[i % PALETTE.length]), hoverOffset: 4 }] },
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: { legend: { display: false }, datalabels: LABEL_INSIDE }
			}
		};
	}

	function hallRows(collection: GameCollection) {
		const halls = [...collection.getSportHallsCount()].sort(([, a], [, b]) => b - a);
		const rows: { label: string; value: number; muted?: boolean }[] = halls.slice(0, MAX_HALLS).map(([label, value]) => ({ label, value }));
		const others = halls.slice(MAX_HALLS).reduce((sum, [, value]) => sum + value, 0);
		if (others) rows.push({ label: t('otherHalls'), value: others, muted: true });
		return rows;
	}

	const percent = (part: number, total: number) => roundNumber(total ? (100 * part) / total : 0);
</script>

<div class="d-flex flex-wrap align-items-center gap-3 mb-3">
	<div class="avatar" aria-hidden="true">{initials}</div>
	<div class="flex-grow-1">
		<h1 class="h3 fw-bold m-0">{player.getNameFormatted()}</h1>
		<div class="d-flex flex-wrap align-items-center gap-2 text-body-secondary">
			{#await details then { club, number, goalkeeper }}
				{#if club}
					{const logo = $derived(getClubLogo(club))}
					{#if logo}<img class="club-logo" src={logo} alt="" />{/if}
					<span class="fw-semibold text-body">{club.name}</span>
				{/if}
				{#if number !== null}
					<span class="badge text-bg-primary" title={t('shirtNumber')}>#{number}</span>
				{/if}
				{#if goalkeeper !== null}
					<span class="badge border text-body">{t(goalkeeper ? 'goalkeeper' : 'fieldPlayer')}</span>
				{/if}
			{/await}
			<span>{age}</span>
		</div>
	</div>
	<button type="button" class="btn btn-primary" disabled={compared} onclick={addToComparison}>
		{t(compared ? 'inSelection' : 'addToSelection')}
	</button>
</div>

{#await loading}
	<Spinner />
{:then collection}
	{const stats = $derived(collection.computeStats())}
	<div class="row g-3 mb-3">
		{#snippet tile(label: string, value: string | number, note = '')}
			<div class="col-6 col-lg-3">
				<div class="main-div h-100 mb-0">
					<div class="text-body-secondary small">{label}</div>
					<div class="tile-value">{value}</div>
					<div class="text-body-secondary small">{note}</div>
				</div>
			</div>
		{/snippet}
		{@render tile(t('gamesPlayed'), stats.gamesPlayed)}
		{@render tile(
			t('winRate'),
			`${Math.round(percent(stats.won, stats.gamesPlayed))} %`,
			t('record', { won: stats.won, tie: stats.tie, lost: stats.lost })
		)}
		<div class="col-lg-6">
			<GoalInvolvement {stats} />
		</div>
	</div>

	<div class="main-div">
		<h5>{t('evolution')}</h5>
		<StatsChart players={[player]} settings={detail.settings} id="detail" />
	</div>

	{#await details then { spells }}
		{#if spells.length}
			<TeamHistory {spells} />
		{/if}
	{/await}

	<div class="row g-3 mb-3">
		<!-- The teammates chart needs the whole width for its labels -->
		<div class={['d-flex flex-column', listViews.teammates === 'chart' ? 'col-12' : 'col-lg-6']}>
			{#await teammates(collection)}
				<Spinner />
			{:then { mates, missing }}
				{#if missing}
					<p class="alert alert-warning py-2">{t('lineupsMissing', { n: missing })}</p>
				{/if}
				<RankedBars
					id="teammates"
					title={t('teammates')}
					rows={mates.slice(0, MAX_TEAMMATES)}
					config={() => teammatesChart(mates)}
					bind:view={listViews.teammates}
				/>
			{:catch}
				<p class="text-danger">{t('serverErrorDetail', { subject: t('teammates') })}</p>
			{/await}
		</div>
		<div class={listViews.teammates === 'chart' ? 'col-12' : 'col-lg-6'}>
			<RankedBars
				id="sporthalls"
				title={t('sporthalls')}
				rows={hallRows(collection)}
				config={() => hallsChart(collection)}
				bind:view={listViews.sporthalls}
			/>
		</div>
	</div>
{:catch}
	<p class="text-danger">{t('serverErrorDetail', { subject: player.name })}</p>
{/await}

<style>
	.avatar {
		width: 64px;
		height: 64px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--app-accent-soft);
		color: var(--app-accent);
		font-size: 1.4rem;
		font-weight: 700;
	}

	.club-logo {
		width: 32px;
		height: 32px;
		object-fit: contain;
	}

	.tile-value {
		font-size: 2.25rem;
		font-weight: 700;
	}
</style>
