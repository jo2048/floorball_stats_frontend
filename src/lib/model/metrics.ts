import type { MessageKey } from '#lib/i18n/messages.ts';
import type { Stats } from '#lib/model/game.ts';

export interface PlayerStats {
	name: string;
	age: number;
	stats: Stats;
}

interface Metric {
	label: MessageKey;
	value: (player: PlayerStats) => number;
	/** Can be divided by the number of games played */
	perGame?: boolean;
	/** Has no meaning for a player without any game */
	needsGames?: boolean;
}

/** Data that can be put on an axis of the team comparison chart. Add an entry here to offer a new one. */
export const METRICS = {
	age: { label: 'axisAge', value: (p) => p.age },
	gamesPlayed: { label: 'gamesPlayed', value: (p) => p.stats.gamesPlayed },
	goals: { label: 'goals', value: (p) => p.stats.goals, perGame: true },
	assists: { label: 'assists', value: (p) => p.stats.assists, perGame: true },
	points: { label: 'points', value: (p) => p.stats.goals + p.stats.assists, perGame: true },
	faults: { label: 'faults', value: (p) => p.stats.faults, perGame: true },
	won: { label: 'won', value: (p) => p.stats.won, perGame: true },
	winRate: { label: 'winRate', value: (p) => (100 * p.stats.won) / p.stats.gamesPlayed, needsGames: true }
} satisfies Record<string, Metric>;

export type MetricKey = keyof typeof METRICS;

/** Value of a metric for a player, or null when it cannot be computed */
export function metricValue(key: MetricKey, ratios: boolean, player: PlayerStats): number | null {
	const metric: Metric = METRICS[key];
	const divide = ratios && metric.perGame;
	if ((divide || metric.needsGames) && player.stats.gamesPlayed === 0) return null;
	return divide ? metric.value(player) / player.stats.gamesPlayed : metric.value(player);
}
