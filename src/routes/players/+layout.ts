import { Season } from '#lib/model/season.ts';

// The club names shown on the player cards must be known, even when a player page is opened directly
export async function load({ parent }) {
	await parent();
	const season = Season.getCurrentSeason() ?? Season.getSeasonsSorted()[0];
	if (season) await Season.getClubsBySeason(season.id);
}
