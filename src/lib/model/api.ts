// Every call to the backend goes through here. Responses are kept in the browser (IndexedDB),
// for the durations set in ../cache.config.ts. If the browser cannot store them, the server is always asked.
import { CACHE_CONFIG } from '../cache.config.ts';
import { Config } from '../config.js';
import { readJson } from './encoding.js';

const DB_NAME = 'floorball-stats-cache';
const STORE = 'responses';
/** Images take most of the space: they are dropped, except those asked for with `keepImages` */
const IMAGE_FIELDS = ['logo', 'list_logo', 'clublogo', 'photo'];

interface Entry {
	data: any;
	storedAt: number;
}

/** A duration in milliseconds, or a function of the response when it depends on its content */
export type MaxAge = number | ((data: any, storedAt: number) => number);

/** For the data of a season: kept long only if it was fetched once the season was over */
export function forSeason(season: { endDate: Date } | undefined, storedAt: number): number {
	const { pastSeason, currentSeason } = CACHE_CONFIG.durations;
	return season && season.endDate.getTime() < storedAt ? pastSeason : currentSeason;
}

function result<T>(request: IDBRequest<T>) {
	return new Promise<T>((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

let database: Promise<IDBDatabase | null> | undefined;

function openDatabase() {
	database ??= (async () => {
		try {
			const request = indexedDB.open(DB_NAME, 1);
			request.onupgradeneeded = () => request.result.createObjectStore(STORE);
			const db = await result(request);
			removeOutdated(db);
			return db;
		} catch {
			return null;
		}
	})();
	return database;
}

const keyPrefix = () => `${CACHE_CONFIG.version} `;

/** Deletes the entries of another version, and those too old to be used again */
function removeOutdated(db: IDBDatabase) {
	const oldest = Date.now() - Math.max(...Object.values(CACHE_CONFIG.durations));
	const cursorRequest = db.transaction(STORE, 'readwrite').objectStore(STORE).openCursor();
	cursorRequest.onsuccess = () => {
		const cursor = cursorRequest.result;
		if (!cursor) return;
		if (!String(cursor.key).startsWith(keyPrefix()) || cursor.value.storedAt < oldest) cursor.delete();
		cursor.continue();
	};
}

async function read(key: string): Promise<Entry | undefined> {
	const db = await openDatabase();
	if (!db) return;
	try {
		return await result(db.transaction(STORE).objectStore(STORE).get(key));
	} catch {
		return;
	}
}

async function write(key: string, data: unknown) {
	const db = await openDatabase();
	try {
		db?.transaction(STORE, 'readwrite').objectStore(STORE).put({ data, storedAt: Date.now() }, key);
	} catch {
		// storage full or refused: the response is simply not kept
	}
}

function removeImages(value: any, keep: string[]) {
	if (value === null || typeof value !== 'object') return;
	for (const field of IMAGE_FIELDS) if (!keep.includes(field)) delete value[field];
	Object.values(value).forEach((child) => removeImages(child, keep));
}

const pending = new Map<string, Promise<any>>();

/**
 * Response of the backend, from the cache when it is recent enough.
 * `isValid` tells whether a response is worth keeping, so that errors are asked again.
 * Throws when the server cannot be reached or refuses the request.
 */
export function apiRequest(
	endpoint: string,
	payload: object | null,
	maxAge: MaxAge,
	isValid: (data: any) => boolean = Array.isArray,
	keepImages: string[] = []
): Promise<any> {
	const url = Config.getInstance().baseUrl + endpoint;
	const body = payload && JSON.stringify(payload);
	const key = `${keyPrefix()}${url} ${body ?? ''}`;

	let request = pending.get(key);
	if (!request) {
		request = (async () => {
			if (CACHE_CONFIG.enabled) {
				const entry = await read(key);
				if (entry) {
					const age = Date.now() - entry.storedAt;
					const limit = typeof maxAge === 'number' ? maxAge : maxAge(entry.data, entry.storedAt);
					if (age < limit) return entry.data;
				}
			}
			const response = await fetch(url, body ? { method: 'POST', body } : undefined);
			if (!response.ok) throw new Error(`Response status: ${response.status} for ${endpoint} ${body ?? ''}`);
			const data = await readJson(response);
			removeImages(data, keepImages);
			if (CACHE_CONFIG.enabled && isValid(data)) write(key, data);
			return data;
		})().finally(() => pending.delete(key));
		pending.set(key, request);
	}
	return request;
}
