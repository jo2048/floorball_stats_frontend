import { Chart, Tooltip, type ChartConfiguration } from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { untrack } from 'svelte';

Chart.register(ChartDataLabels);

export function roundNumber(value: number) {
	return Math.round(value * 100 + Number.EPSILON) / 100;
}

/** Svelte attachment drawing a chart on a canvas, redrawn when the configuration changes */
export function chart(config: () => ChartConfiguration<any>) {
	return (canvas: HTMLCanvasElement) => {
		const instance = new Chart(canvas, untrack(config));
		$effect(() => {
			const { data, options } = config();
			instance.data = data;
			instance.options = options;
			instance.update();
		});
		return () => instance.destroy();
	};
}

export function doughnut(labels: string[], data: number[], title: string, colors?: string[], legend = true): ChartConfiguration<any> {
	return {
		type: 'doughnut',
		data: { labels, datasets: [{ data, hoverOffset: 4, ...(colors ? { backgroundColor: colors } : {}) }] },
		options: { plugins: { title: { display: true, text: title }, legend: { display: legend } } }
	};
}

export { Chart, Tooltip };
