<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import Spinner from '#lib/components/Spinner.svelte';
	import TeamDetails from '#lib/components/TeamDetails.svelte';
	import { getTeamPlayers } from '#lib/model/fetch_player_data.ts';
	import { GameCollection } from '#lib/model/game.ts';
	import { Player } from '#lib/model/player.ts';
	import { Season } from '#lib/model/season.ts';
	import { Team } from '#lib/model/team.ts';
	import { teamView } from '#lib/state/views.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	const teamId = $derived(Number(page.params.id));
	const season = $derived(
		Season.getSeasonById(Number(page.url.searchParams.get('season'))) ??
			Season.getCurrentSeason() ??
			Season.getSeasonsSorted()[0]
	);

	async function load(id: number) {
		const data = await getTeamPlayers(id);
		if (!data) throw new Error(`Team ${id} unavailable`);
		const players: Player[] = data.map((e: unknown) => Player.registerPlayer(e));
		const collections = await Promise.all(players.map((p) => GameCollection.loadPlayerGameCollection(p)));
		return { id, collections };
	}

	const loading = $derived(load(teamId));

	// The name and the club of the team are read from its games, so that the address is enough to open the page
	function identify(collections: GameCollection[], id: number, seasonId: number) {
		const games = collections
			.flatMap((c) => c.games)
			.filter((g) => g.playerTeamId === id)
			.sort((a, b) => b.date.getTime() - a.date.getTime());
		const game = games.find((g) => g.getSeason()?.id === seasonId) ?? games[0];
		const home = game?.teamHomeId === id;
		return {
			name: (home ? game?.teamHomeName : game?.teamAwayName) ?? Team.register.get(id)?.name ?? `${t('team')} ${id}`,
			clubId: (home ? game?.clubHomeId : game?.clubAwayId) ?? Team.register.get(id)?.clubId ?? null
		};
	}

	// Show the team of the address in the selectors
	$effect(() => {
		const id = teamId;
		const seasonId = season.id;
		const url = `/teams/${id}?season=${seasonId}`;
		loading.then(
			({ collections }) => {
				if (id !== teamId || seasonId !== season.id) return;
				untrack(() => {
					const { clubId } = identify(collections, id, seasonId);
					teamView.lastUrl = url;
					teamView.seasonId = seasonId;
					if (clubId !== null) teamView.clubId = clubId;
					teamView.teamId = id;
				});
			},
			() => {}
		);
	});

	// The club names of the season must be known
	const clubs = $derived(Season.getClubsBySeason(season.id));
</script>

{#await Promise.all([loading, clubs])}
	<Spinner />
{:then [{ id, collections }]}
	{#key `${id}-${season.id}`}
		<TeamDetails teamId={id} {season} {collections} {...identify(collections, id, season.id)} />
	{/key}
{:catch}
	<div class="main-div">
		<p class="text-danger m-0">{t('serverError')}</p>
	</div>
{/await}
