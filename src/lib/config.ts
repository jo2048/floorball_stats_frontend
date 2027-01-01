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

// Mid tones, readable on both the light and the dark theme
const COLORS: Record<StatKey, string> = {
	gamesPlayed: '#4c7ef0',
	goals: '#14a394',
	assists: '#e08a1e',
	faults: '#e5484d',
	won: '#14a394',
	lost: '#e5484d',
	tie: '#8b95a7',
	goalsNotInvolved: '#8b95a7'
};

// For charts with one colour per entry. Chart.js cannot pick them itself once the theme changes its default colours
const PALETTE = ['#4c7ef0', '#14a394', '#e08a1e', '#e5484d', '#8e63ce', '#d6649b', '#5aa832', '#2aa7c9', '#b8860b', '#8b95a7'];

export { Config, COLORS, PALETTE };
