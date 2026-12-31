export const errors = $state<{ id: number; subject: string; time: Date }[]>([]);
let nextId = 0;

export function reportError(subject: string) {
	errors.push({ id: nextId++, subject, time: new Date() });
}

export function dismissError(id: number) {
	const index = errors.findIndex((e) => e.id === id);
	if (index >= 0) errors.splice(index, 1);
}
