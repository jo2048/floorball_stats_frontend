<script lang="ts">
	import { page } from '$app/state';
	import PlayerDetails from '#lib/components/PlayerDetails.svelte';
	import Spinner from '#lib/components/Spinner.svelte';
	import { Player } from '#lib/model/player.ts';
	import { addToDetail, detail } from '#lib/state/views.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	async function load(id: number) {
		const player = await Player.getPlayerById(id);
		addToDetail(player);
		detail.lastId = player.id;
		return player;
	}

	const loading = $derived(load(Number(page.params.id)));
</script>

{#await loading}
	<Spinner />
{:then player}
	<div class="main-div">
		{#key player.id}
			<PlayerDetails {player} />
		{/key}
	</div>
{:catch}
	<div class="main-div">
		<p class="text-danger m-0">{t('playerNotFound')}</p>
	</div>
{/await}
