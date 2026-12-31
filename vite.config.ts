import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
	define: {
		// "BELGIUM" (default), "FRANCE" or "DEV", selected with `vite build --mode <name>`
		__COUNTRY__: JSON.stringify(mode === 'france' ? 'FRANCE' : mode === 'local' ? 'DEV' : 'BELGIUM')
	},
	plugins: [
		sveltekit({
			// Client-side only application: every URL falls back to index.html
			adapter: adapter({ fallback: 'index.html' })
		})
	]
}));
