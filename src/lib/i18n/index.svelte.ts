import { en, fr, nl, type MessageKey } from './messages';

const dictionaries = { en, fr, nl };
export type Locale = keyof typeof dictionaries;
export const locales = Object.keys(dictionaries) as Locale[];

const STORAGE_KEY = 'locale';

function initialLocale(): Locale {
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored && stored in dictionaries) return stored as Locale;
	} catch {
		// storage unavailable: fall back to the browser language
	}
	const preferred = globalThis.navigator?.language.slice(0, 2);
	return preferred && preferred in dictionaries ? (preferred as Locale) : 'en';
}

export const i18n = $state({ locale: initialLocale() });

export function setLocale(locale: Locale) {
	i18n.locale = locale;
	try {
		localStorage.setItem(STORAGE_KEY, locale);
	} catch {
		// not persisted
	}
}

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
	return dictionaries[i18n.locale][key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]));
}
