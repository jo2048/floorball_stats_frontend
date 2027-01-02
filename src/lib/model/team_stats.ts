// Statistics of a team, computed from the match histories of its players.
// Every game given to these functions was played for the team, so that
// PlayerGame's "own team" methods (isWon, getGoalsByTeam...) apply to the team.
import type { GameCollection, PlayerGame } from './game.ts';

export interface Record_ {
	games: number;
	won: number;
	tie: number;
	lost: number;
	goalsFor: number;
	goalsAgainst: number;
}

/** Games played by the team, each once, most recent first */
export function teamGames(collections: GameCollection[], teamId: number): PlayerGame[] {
	const games = new Map<number, PlayerGame>();
	for (const collection of collections)
		for (const game of collection.games) if (game.isPlayed && game.playerTeamId === teamId) games.set(game.id, game);
	return [...games.values()].sort((a, b) => b.date.getTime() - a.date.getTime() || b.time.localeCompare(a.time));
}

export function record(games: PlayerGame[]): Record_ {
	const total = { games: games.length, won: 0, tie: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 };
	for (const game of games) {
		const outcome = game.isWon();
		total[outcome === 'WON' ? 'won' : outcome === 'TIE' ? 'tie' : 'lost']++;
		total.goalsFor += game.getGoalsByTeam();
		total.goalsAgainst += game.getGoalsConceded();
	}
	return total;
}

export const isHome = (game: PlayerGame) => game.playerTeamId === game.teamHomeId;
export const opponentName = (game: PlayerGame) => (isHome(game) ? game.teamAwayName : game.teamHomeName);

export function byOpponent(games: PlayerGame[]) {
	const groups = new Map<number, PlayerGame[]>();
	for (const game of games) {
		const id = isHome(game) ? game.teamAwayId : game.teamHomeId;
		groups.set(id, [...(groups.get(id) ?? []), game]);
	}
	return [...groups]
		.map(([id, list]) => ({ id, name: opponentName(list[0]), ...record(list) }))
		.sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
}

/** Goals for and against in each period. Penalty shootouts are not part of them. */
export function byPeriod(games: PlayerGame[]) {
	const periods = [0, 1, 2, 3].map((index) => ({ index, goalsFor: 0, goalsAgainst: 0 }));
	for (const game of games) {
		const [own, other] = isHome(game)
			? [game.periodsHome, game.periodsAway]
			: [game.periodsAway, game.periodsHome];
		for (const period of periods) {
			period.goalsFor += own[period.index];
			period.goalsAgainst += other[period.index];
		}
	}
	// overtime is only listed if a goal was scored in it
	return periods.filter((p) => p.index < 3 || p.goalsFor + p.goalsAgainst > 0);
}
