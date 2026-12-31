import { Season } from '#lib/model/season.ts';

export const ssr = false;
export const prerender = false;

export async function load() {
	await Season.init();
}
