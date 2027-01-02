<!-- Goals and assists of a player, as shares of the goals their teams scored in their games -->
<script lang="ts">
	import { roundNumber } from '#lib/charts.svelte.ts';
	import { COLORS } from '#lib/config.ts';
	import type { Stats } from '#lib/model/game.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { stats }: { stats: Stats } = $props();

	const total = $derived(Math.max(stats.goalsByTeam, stats.goals + stats.assists));
	const segments = $derived(
		[
			{ key: 'goals' as const, value: stats.goals },
			{ key: 'assists' as const, value: stats.assists },
			{ key: 'goalsNotInvolved' as const, value: total - stats.goals - stats.assists }
		].map((s) => ({ ...s, share: total ? (100 * s.value) / total : 0 }))
	);
</script>

<div class="main-div h-100 mb-0">
	<div class="d-flex flex-wrap justify-content-between gap-2 text-body-secondary small">
		<span>{t('teamGoals', { n: stats.goalsByTeam })}</span>
		<span>{t('involvement', { n: roundNumber(stats.goalsInvolvementRate * 100) })}</span>
	</div>
	<div class="bar my-3" aria-hidden="true">
		{#each segments as segment (segment.key)}
			<span style:width="{segment.share}%" style:background={COLORS[segment.key]} title="{t(segment.key)}: {segment.value}"></span>
		{/each}
	</div>
	<ul class="list-unstyled d-flex flex-wrap column-gap-4 row-gap-1 m-0">
		{#each segments as segment (segment.key)}
			<li class="d-flex align-items-center gap-2">
				<span class="dot" style:background={COLORS[segment.key]} aria-hidden="true"></span>
				<span class="fs-4 fw-bold">{segment.value}</span>
				<span class="small">
					{t(segment.key)}
					<span class="text-body-secondary">· {Math.round(segment.share)} %</span>
				</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.bar {
		display: flex;
		height: 24px;
		border-radius: 6px;
		overflow: hidden;
		background: var(--app-accent-soft);
	}

	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
</style>
