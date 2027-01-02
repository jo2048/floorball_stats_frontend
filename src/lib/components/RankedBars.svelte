<script lang="ts">
	import type { ChartConfiguration } from 'chart.js/auto';
	import { chart } from '#lib/charts.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { ListView } from '#lib/state/views.svelte.ts';

	interface Props {
		id: string;
		title: string;
		/** Labels with a bar proportional to their value, largest first */
		/** `note` is written after the value, a percentage for example */
		rows: { label: string; value: number; href?: string; muted?: boolean; note?: string }[];
		/** Chart shown instead of the list */
		config: () => ChartConfiguration<any>;
		view: ListView;
	}

	let { id, title, rows, config, view = $bindable() }: Props = $props();

	const max = $derived(Math.max(1, ...rows.map((r) => r.value)));
</script>

<section class="main-div h-100 mb-0">
	<div class="d-flex align-items-center justify-content-between gap-2 mb-3">
		<h5 class="m-0">{title}</h5>
		<div class="btn-group" role="group">
			<input type="radio" id="{id}-table-view-btn" class="btn-check view-btn" value="table" aria-label={t('tableView')} bind:group={view} />
			<label class="btn btn-outline-secondary" for="{id}-table-view-btn" title={t('tableView')}>
				<i class="bi bi-list"></i>
			</label>
			<input type="radio" id="{id}-chart-view-btn" class="btn-check view-btn" value="chart" aria-label={t('chartView')} bind:group={view} />
			<label class="btn btn-outline-secondary" for="{id}-chart-view-btn" title={t('chartView')}>
				<i class="bi bi-pie-chart"></i>
			</label>
		</div>
	</div>
	{#if view === 'chart'}
		<div class="list-chart">
			<canvas {@attach chart(config)}></canvas>
		</div>
	{:else}
		<ul class="list-unstyled m-0 d-flex flex-column gap-2">
			{#each rows as row (row.href ?? row.label)}
				<li class={['ranked-row', { 'with-note': row.note }]}>
					{#if row.href}
						<a class="text-truncate" href={row.href}>{row.label}</a>
					{:else}
						<span class="text-truncate" title={row.label}>{row.label}</span>
					{/if}
					<span class="track" aria-hidden="true">
						<span class={['fill', { 'opacity-50': row.muted }]} style:width="{(100 * row.value) / max}%"></span>
					</span>
					<span class="text-end text-nowrap">
						{row.value}
						{#if row.note}<span class="text-body-secondary small">· {row.note}</span>{/if}
					</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.list-chart {
		position: relative;
		height: 600px;
	}

	.ranked-row {
		display: grid;
		grid-template-columns: minmax(0, 11rem) 1fr 2.5rem;
		align-items: center;
		gap: 12px;
	}

	.ranked-row.with-note {
		grid-template-columns: minmax(0, 11rem) 1fr 5.5rem;
	}

	.track,
	.fill {
		display: block;
		height: 8px;
		border-radius: 4px;
	}

	.track {
		background: var(--app-accent-soft);
	}

	.fill {
		background: var(--app-accent);
	}
</style>
