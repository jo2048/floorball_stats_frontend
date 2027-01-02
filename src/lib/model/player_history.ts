// What the match list of a player says about them: teams played for, shirt number, position
import type { PlayerGame } from './game.ts';
import type { Season } from './season.ts';

export interface TeamSpell {
	season: Season | undefined;
	teamId: number;
	teamName: string;
	clubId: number;
	numbers: number[];
	gamesPlayed: number;
	goals: number;
	assists: number;
	lastGame: Date;
}

const newestFirst = (games: PlayerGame[]) => games.filter((g) => g.isPlayed).sort((a, b) => b.date.getTime() - a.date.getTime());

/** One entry per season and team, newest first */
export function teamHistory(games: PlayerGame[]): TeamSpell[] {
	const spells = new Map<string, TeamSpell>();
	for (const game of newestFirst(games)) {
		const season = game.getSeason();
		const teamId = Number(game.playerTeamId);
		const home = teamId === Number(game.teamHomeId);
		const key = `${season?.id} ${teamId}`;
		let spell = spells.get(key);
		if (!spell) {
			spell = {
				season,
				teamId,
				teamName: home ? game.teamHomeName : game.teamAwayName,
				clubId: Number(home ? game.clubHomeId : game.clubAwayId),
				numbers: [],
				gamesPlayed: 0,
				goals: 0,
				assists: 0,
				lastGame: game.date
			};
			spells.set(key, spell);
		}
		const number = Number(game.playerNumber);
		if (number > 0 && !spell.numbers.includes(number)) spell.numbers.push(number);
		spell.gamesPlayed++;
		spell.goals += game.playerGoals;
		spell.assists += game.playerAssists;
	}
	const start = (s: TeamSpell) => s.season?.startDate.getTime() ?? 0;
	return [...spells.values()].sort((a, b) => start(b) - start(a) || b.lastGame.getTime() - a.lastGame.getTime());
}

/** The number worn in the latest game, for the given club if the player already played for it */
export function shirtNumber(games: PlayerGame[], clubId: number | null): number | null {
	const numbered = newestFirst(games).filter((g) => Number(g.playerNumber) > 0);
	const forClub = numbered.find((g) => Number(Number(g.playerTeamId) === Number(g.teamHomeId) ? g.clubHomeId : g.clubAwayId) === clubId);
	const game = forClub ?? numbered[0];
	return game ? Number(game.playerNumber) : null;
}

/** Goalkeeper if they were one in most of their last games; null without any game */
export function isGoalkeeper(games: PlayerGame[]): boolean | null {
	const recent = newestFirst(games).slice(0, 10);
	if (!recent.length) return null;
	return recent.filter((g) => g.playerIsGoalkeeper).length > recent.length / 2;
}
