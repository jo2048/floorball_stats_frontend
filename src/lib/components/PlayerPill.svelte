<!-- A player who can be put on a chart: the name adds or removes them, the icon opens their page -->
<script lang="ts">
	import type { Player } from '#lib/model/player.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	interface Props {
		player: Player;
		shown: boolean;
		/** True when the player cannot be added to the chart */
		disabled?: boolean;
		/** Color of the team of the player */
		color?: string;
		ontoggle: () => void;
		/** Offers to remove the player from the list */
		onremove?: () => void;
	}

	let { player, shown, disabled = false, color, ontoggle, onremove }: Props = $props();
</script>

<div class="btn-group" role="group" aria-label={player.name}>
	<button
		type="button"
		class={['btn btn-quiet btn-sm rounded-start-pill ps-3', { active: shown }]}
		aria-pressed={shown}
		{disabled}
		onclick={ontoggle}
	>
		{#if color}
			<span class="dot" style:background-color={color} aria-hidden="true"></span>
		{/if}
		{player.name}
	</button>
	<a
		class={['btn btn-quiet btn-sm', { 'rounded-end-pill': !onremove }]}
		href="/players/{player.id}"
		title={t('viewDetails', { name: player.name })}
		aria-label={t('viewDetails', { name: player.name })}
	>
		<i class="bi bi-box-arrow-up-right"></i>
	</a>
	{#if onremove}
		<button type="button" class="btn btn-quiet btn-sm rounded-end-pill" title={t('remove')} aria-label={t('remove')} onclick={onremove}>
			<i class="bi bi-x-lg"></i>
		</button>
	{/if}
</div>

<style>
	.dot {
		display: inline-block;
		width: 0.6rem;
		height: 0.6rem;
		margin-right: 0.35rem;
		border-radius: 50%;
		/* stays visible when the color of the team is close to the background */
		border: 1px solid var(--bs-secondary-color);
	}
</style>
