// Some texts returned by the API are UTF-8 bytes that were read as Latin-1 / Windows-1252
// ("ClÃ©ment" instead of "Clément"). This repairs them; correct texts are left untouched.

// Characters that Windows-1252 puts in the 0x80-0x9F range, with their byte value
const WINDOWS_1252: Record<string, number> = {
	'€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88,
	'‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93,
	'”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b,
	'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f
};

const NEXT = `[\\u0080-\\u00BF${Object.keys(WINDOWS_1252).join('')}]`;
// A UTF-8 sequence of 2 or 3 bytes, seen as separate characters
const BROKEN = new RegExp(`[\\u00C2-\\u00DF]${NEXT}|[\\u00E0-\\u00EF]${NEXT}{2}`, 'g');

const decoder = new TextDecoder('utf-8', { fatal: true });

export function fixEncoding(text: string): string {
	return text.replace(BROKEN, (sequence) => {
		const bytes = Uint8Array.from(sequence, (c) => WINDOWS_1252[c] ?? c.charCodeAt(0));
		try {
			return decoder.decode(bytes);
		} catch {
			return sequence;
		}
	});
}

/** Same as response.json(), with every text repaired */
export async function readJson(response: Response): Promise<any> {
	return JSON.parse(await response.text(), (_, value) => (typeof value === 'string' ? fixEncoding(value) : value));
}
