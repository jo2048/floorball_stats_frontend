// Settings of the browser cache (IndexedDB). A change takes effect once the site is rebuilt and redeployed.
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const CACHE_CONFIG = {
	/** false: always ask the server */
	enabled: true,

	/** Increase this number to make every visitor drop what is stored */
	version: 1,

	/** How long a response of the server is reused */
	durations: {
		/** Lineups, tournaments, clubs and teams of a finished season */
		pastSeason: 30 * DAY,
		/** Player and match lists, search results, and everything about the current season */
		currentSeason: 1 * HOUR,
		/** The list of seasons */
		seasonList: 1 * DAY
	}
};
