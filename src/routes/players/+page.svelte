<script lang="ts">
	import PlayerCard from '#lib/components/PlayerCard.svelte';
	import PlayerDetails from '#lib/components/PlayerDetails.svelte';
	import PlayerSearch from '#lib/components/PlayerSearch.svelte';
	import type { Player } from '#lib/model/player.ts';
	import { detail } from '#lib/state/views.svelte.ts';

	function add(player: Player) {
		if (!detail.players.some((p) => p.id === player.id)) detail.players.push(player);
	}
</script>

<div class="col-12 col-xl-10">
	<div class="main-div">
		<PlayerSearch onfound={add} />
		<div class="d-flex flex-wrap gap-3 m-3 justify-content-center">
			{#each detail.players as player (player.id)}
				<PlayerCard {player} selected={detail.focused?.id === player.id} onclick={() => (detail.focused = player)} />
			{/each}
		</div>
	</div>
	{#if detail.focused}
		<div class="main-div">
			{#key detail.focused.id}
				<PlayerDetails player={detail.focused} />
			{/key}
		</div>
	{/if}
</div>
