interface CountryConfig {
	country: 'BELGIUM' | 'FRANCE';
	baseUrl: string;
	originalSiteUrl: string;
	originalSiteName: string;
}

const CONFIGS: Record<string, CountryConfig> = {
	BELGIUM: {
		country: 'BELGIUM',
		baseUrl: 'https://www.floorballbelgium.be/api/',
		originalSiteUrl: 'https://www.floorballbelgium.be/',
		originalSiteName: 'BFF'
	},
	FRANCE: {
		country: 'FRANCE',
		baseUrl: 'https://visu.floorball.fr/api/',
		originalSiteUrl: 'https://visu.floorball.fr/fr',
		originalSiteName: 'visu.floorball.fr'
	},
	DEV: {
		country: 'BELGIUM',
		baseUrl: 'http://127.0.0.1:5000/caching/',
		originalSiteUrl: 'https://www.floorballbelgium.be/',
		originalSiteName: 'BFF'
	}
};

declare const __COUNTRY__: string;

class Config {
	static getInstance(): CountryConfig {
		return CONFIGS[__COUNTRY__];
	}
}

export type StatKey =
	| 'gamesPlayed' | 'goals' | 'assists' | 'faults'
	| 'won' | 'tie' | 'lost' | 'goalsNotInvolved';

const COLORS: Record<StatKey, string> = {
	gamesPlayed: 'rgba(54, 162, 235, 0.5)',
	goals: 'rgba(7, 130, 7, 0.5)',
	assists: 'rgba(230, 197, 12, 0.5)',
	faults: 'rgba(236, 2, 2, 0.5)',
	won: 'rgba(7, 130, 7, 0.5)',
	lost: 'rgba(236, 10, 10, 0.5)',
	tie: 'rgba(54, 162, 235, 0.5)',
	goalsNotInvolved: 'rgba(54, 162, 235, 0.5)'
};

export { Config, COLORS };
