<script lang="ts">
	import { page } from '$app/state';
	import PlayerSearch from '#lib/components/PlayerSearch.svelte';
	import { addToDetail, detail } from '#lib/state/views.svelte.ts';

	let { children } = $props();
</script>

<div class="page">
	<div class="main-div">
		<PlayerSearch onfound={addToDetail} />
		<!-- Players seen or found so far -->
		<nav class="d-flex flex-wrap gap-2">
			{#each detail.players as player (player.id)}
				{const current = $derived(page.params.id === String(player.id))}
				<a
					class={['btn btn-quiet btn-sm rounded-pill', { active: current }]}
					aria-current={current ? 'page' : undefined}
					href="/players/{player.id}"
					data-sveltekit-noscroll>{player.getNameFormatted()}</a
				>
			{/each}
		</nav>
	</div>
	{@render children()}
</div>
