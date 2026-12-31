<script lang="ts">
	import { page } from '$app/state';
	import PlayerCard from '#lib/components/PlayerCard.svelte';
	import PlayerSearch from '#lib/components/PlayerSearch.svelte';
	import { addToDetail, detail } from '#lib/state/views.svelte.ts';

	let { children } = $props();
</script>

<div class="col-12 col-xl-10">
	<div class="main-div">
		<PlayerSearch onfound={addToDetail} />
		<div class="d-flex flex-wrap gap-3 m-3 justify-content-center">
			{#each detail.players as player (player.id)}
				<PlayerCard {player} selected={page.params.id === String(player.id)} />
			{/each}
		</div>
	</div>
	{@render children()}
</div>
