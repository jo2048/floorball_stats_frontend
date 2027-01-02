import { redirect } from '@sveltejs/kit';

// The team view is the landing page
export function load() {
	redirect(307, '/teams');
}
