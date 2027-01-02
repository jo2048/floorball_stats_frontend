// State of each view, kept here so that it survives navigation between views.
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import type { Player } from '../model/player';
import type { Team } from '../model/team';
import type { MetricKey } from '../model/metrics';

export interface ChartSettings {
	mode: 'stats' | 'wonTieLost';
	ratios: boolean;
	shown: { gamesPlayed: boolean; goals: boolean; assists: boolean; faults: boolean };
	grouping: 'SEASON' | 'TOURNAMENT';
	/** Games counted by a chart of several players */
	filter: 'none' | 'season' | 'tournament';
	seasonId: number | null;
	tournamentId: number | null;
}

export function defaultSettings(): ChartSettings {
	return {
		mode: 'stats',
		ratios: false,
		shown: { gamesPlayed: true, goals: true, assists: true, faults: true },
		grouping: 'SEASON',
		filter: 'none',
		tournamentId: null,
		seasonId: null
	};
}

/** Players view */
export type ListView = 'table' | 'chart';
/** How the lists of the player page are displayed, kept from one player to the next */
export const listViews = $state({
	teammates: 'table' as ListView,
	sporthalls: 'table' as ListView,
	teamGoals: 'table' as ListView,
	teamAssists: 'table' as ListView
});

export const detail = $state({
	players: [] as Player[],
	lastId: null as number | null,
	settings: defaultSettings()
});

/** Team view */
export const teamView = $state({
	seasonId: null as number | null,
	clubId: null as number | null,
	teamId: null as number | null,
	/** Address of the last team shown */
	lastUrl: null as string | null,
	/** Team and season for which the chart settings below were chosen */
	chartKey: null as string | null,
	settings: defaultSettings()
});
/** Players added to (true) or taken out of (false) the team chart by the user */
export const teamChartChoices = new SvelteMap<number, boolean>();

/** Compare view */
export const compare = $state({
	clubId: null as number | null,
	teamId: null as number | null,
	x: 'age' as MetricKey,
	y: 'gamesPlayed' as MetricKey,
	ratios: false,
	/** Season of the scatter chart, null for all seasons */
	seasonId: null as number | null,
	/** Settings of the bar chart */
	settings: { ...defaultSettings(), filter: 'season' } as ChartSettings
});
/** Players of the pool who are on the bar chart */
export const compareSelected = new SvelteSet<number>();
/** Players added to the pool by their name */
export const compareExtras = new SvelteMap<number, Player>();
export const comparedTeams = new SvelteMap<number, { team: Team; color: string }>();

export function addToDetail(player: Player) {
	if (!detail.players.some((p) => p.id === player.id)) detail.players.push(player);
}
