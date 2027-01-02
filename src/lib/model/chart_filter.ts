// Which games, and by default which players, a bar chart of several players shows
import { GameCollection } from './game.ts';
import { Season } from './season.ts';
import type { Tournament } from './tournament.ts';
import type { ChartSettings } from '../state/views.svelte.ts';

/** The games of each player which match the filter of the chart */
export function applyFilter(collections: GameCollection[], { filter, seasonId, tournamentId }: ChartSettings) {
	if (filter === 'season' && seasonId !== null) {
		const season = Season.getSeasonById(seasonId);
		return collections.map((c) => c.filterOnSeason(season!));
	}
	if (filter === 'tournament' && tournamentId !== null)
		return collections.map((c) => c.filterOnTournament(tournamentId));
	return collections;
}

/** A player is on the chart if the user chose so, and otherwise if they played one of the games */
export function isShown(filtered: GameCollection, choices?: ReadonlyMap<number, boolean>) {
	return choices?.get(filtered.player.id) ?? filtered.getGamesPlayedCount() > 0;
}

/** Tournaments in which one of the players has games, grouped by season, latest season first */
export function tournamentsBySeason(collections: GameCollection[]) {
	const tournaments = new Map<number, Tournament>();
	for (const collection of collections)
		for (const { tournament, isPlayed } of collection.games)
			// games without tournament have a placeholder with a negative id
			if (isPlayed && tournament.season && Number(tournament.id) >= 0) tournaments.set(Number(tournament.id), tournament);

	const seasons = Season.sortSeasons([...new Set([...tournaments.values()].map((x) => x.season))]);
	return seasons.map((season) => ({
		season,
		tournaments: [...tournaments]
			.filter(([, tournament]) => tournament.season === season)
			.map(([id, tournament]) => ({ id, name: tournament.getNameFormatted()[1] }))
			.sort((a, b) => a.name.localeCompare(b.name))
	}));
}
