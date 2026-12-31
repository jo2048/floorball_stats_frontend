<script lang="ts">
	import { searchPlayerByName } from '#lib/model/fetch_player_data.ts';
	import { Player } from '#lib/model/player.ts';
	import { reportError } from '#lib/state/errors.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { onfound }: { onfound: (player: Player) => void } = $props();

	let name = $state('');
	let input: HTMLInputElement;
	const valid = $derived(/^[a-zA-Z \-]{3,15}$/.test(name));

	async function search(event: SubmitEvent) {
		event.preventDefault();
		if (!valid) return;
		const [status, result] = await searchPlayerByName(name);
		if (status !== 200) return reportError(name);
		for (const data of result as unknown[]) onfound(Player.registerPlayer(data));
	}
</script>

<form class="mb-3 d-flex flex-row column-gap-2" onsubmit={search} novalidate>
	<input
		bind:this={input}
		bind:value={name}
		type="search"
		maxlength="15"
		size="15"
		placeholder={t('namePlaceholder')}
		class={{ 'border-danger': name && !valid }}
	/>
	<button class={['btn', valid ? 'btn-success' : 'btn-secondary']} type="submit" disabled={!valid}>
		{t('searchByNameButton')}
	</button>
</form>
