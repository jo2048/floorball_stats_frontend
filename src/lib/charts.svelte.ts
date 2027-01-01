import { Chart, Tooltip, type ChartConfiguration } from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { untrack } from 'svelte';
import { theme } from '#lib/state/theme.svelte.ts';

Chart.register(ChartDataLabels);
Chart.defaults.font.family = "'Inter Variable', system-ui, sans-serif";

/** A canvas does not follow CSS: give Chart.js the colours of the current theme */
function applyThemeColors(dark: boolean) {
	const text = dark ? '#a4adbb' : '#5b6472';
	Chart.defaults.color = text;
	Chart.defaults.borderColor = dark ? '#2a313d' : '#e4e7ec';
	Chart.defaults.elements.arc.borderColor = dark ? '#181d26' : '#ffffff';
	Chart.defaults.plugins.datalabels!.color = dark ? '#eef1f6' : '#111827';
}

/** Value written inside a coloured area: white with a dark outline, readable on any colour */
export const LABEL_INSIDE = {
	color: '#ffffff',
	textStrokeColor: 'rgba(0, 0, 0, 0.55)',
	textStrokeWidth: 3,
	font: { weight: 'bold' as const, size: 13 }
};

export function roundNumber(value: number) {
	return Math.round(value * 100 + Number.EPSILON) / 100;
}

/** Svelte attachment drawing a chart on a canvas, redrawn when the configuration changes */
export function chart(config: () => ChartConfiguration<any>) {
	return (canvas: HTMLCanvasElement) => {
		applyThemeColors(untrack(() => theme.dark));
		const instance = new Chart(canvas, untrack(config));
		$effect(() => {
			applyThemeColors(theme.dark);
			const { data, options } = config();
			instance.data = data;
			instance.options = options;
			instance.update();
		});
		return () => instance.destroy();
	};
}

export { Chart, Tooltip };
