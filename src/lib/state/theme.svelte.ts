// Light or dark mode: follows the system until the visitor chooses. app.html applies it before the first paint.
const STORAGE_KEY = 'theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function storedChoice() {
	try {
		return localStorage.getItem(STORAGE_KEY);
	} catch {
		return null;
	}
}

export const theme = $state({ dark: storedChoice() ? storedChoice() === 'dark' : systemDark.matches });

systemDark.addEventListener('change', (event) => {
	if (!storedChoice()) theme.dark = event.matches;
});

export function toggleTheme() {
	theme.dark = !theme.dark;
	try {
		localStorage.setItem(STORAGE_KEY, theme.dark ? 'dark' : 'light');
	} catch {
		// not persisted
	}
}
