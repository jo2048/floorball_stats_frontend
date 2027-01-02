<script lang="ts">
	import 'bootstrap/dist/css/bootstrap.min.css';
	import 'bootstrap-icons/font/bootstrap-icons.min.css';
	import '@fontsource-variable/inter';
	import '../theme.css';
	import '../app.css';
	import { page } from '$app/state';
	import { Config } from '#lib/config.ts';
	import { i18n, locales, setLocale, t, type Locale } from '#lib/i18n/index.svelte.ts';
	import { dismissError, errors } from '#lib/state/errors.svelte.ts';
	import { theme, toggleTheme } from '#lib/state/theme.svelte.ts';
	import { detail, teamView } from '#lib/state/views.svelte.ts';

	let { children } = $props();

	const config = Config.getInstance();
	const title = $derived(t(`title_${config.country}`));
	let menuOpen = $state(false);

	const links = [
		{ href: '/', label: 'home' },
		{ href: '/teams', label: 'team' },
		{ href: '/players', label: 'players' },
		{ href: '/compare', label: 'compare' }
	] as const;

	const isActive = (href: string) =>
		page.url.pathname === href || (href !== '/' && page.url.pathname.startsWith(href + '/'));

	$effect(() => {
		document.documentElement.lang = i18n.locale;
		document.documentElement.dataset.bsTheme = theme.dark ? 'dark' : 'light';
	});
</script>

<svelte:head>
	<title>{title}</title>
</svelte:head>

<nav class="navbar app-nav navbar-expand-lg">
	<div class="container-fluid">
		<a class="navbar-brand mx-0" href="/"><img src="/pictures/logo.png" alt="" width="36" height="36" class="mx-3" /></a>
		<span class="navbar-brand my-auto d-none d-sm-block">{title}</span>
		<button class="navbar-toggler" type="button" aria-label={t('menu')} aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>
			<span class="navbar-toggler-icon"></span>
		</button>
		<div class={['collapse navbar-collapse', { show: menuOpen }]}>
			<ul class="navbar-nav gap-3 flex-grow-1">
				{#each links as link (link.href)}
					<li class="nav-item">
						<a
							class={['nav-link', { active: isActive(link.href) }]}
							href={link.href === '/players' && detail.lastId
								? `/players/${detail.lastId}`
								: link.href === '/teams' && teamView.lastUrl
									? teamView.lastUrl
									: link.href}
							onclick={() => (menuOpen = false)}>{t(link.label)}</a
						>
					</li>
				{/each}
			</ul>
			<select
				class="form-select w-auto me-2"
				aria-label={t('language')}
				value={i18n.locale}
				onchange={(e) => setLocale(e.currentTarget.value as Locale)}
			>
				{#each locales as locale (locale)}
					<option value={locale}>{locale.toUpperCase()}</option>
				{/each}
			</select>
			<button
				type="button"
				class="btn btn-quiet me-3"
				aria-label={t(theme.dark ? 'lightMode' : 'darkMode')}
				title={t(theme.dark ? 'lightMode' : 'darkMode')}
				onclick={toggleTheme}
			>
				<i class={['bi', theme.dark ? 'bi-sun' : 'bi-moon']}></i>
			</button>
			<a class="nav-link" href="https://github.com/jo2048/floorball_stats_frontend" target="_blank" rel="noopener" aria-label="GitHub">
				<i class="bi bi-github"></i>
			</a>
		</div>
	</div>
</nav>

<main class="container-fluid d-flex justify-content-center flex-shrink-0">
	{@render children()}
</main>

<div class="toast-container position-fixed bottom-0 end-0 p-3">
	{#each errors as error (error.id)}
		<div class="toast show" role="alert">
			<div class="toast-header bg-danger">
				<strong class="me-auto">{t('serverError')}</strong>
				<small>{error.time.toLocaleTimeString(i18n.locale)}</small>
				<button type="button" class="btn-close" aria-label={t('close')} onclick={() => dismissError(error.id)}></button>
			</div>
			<div class="toast-body">{t('serverErrorDetail', { subject: error.subject })}</div>
		</div>
	{/each}
</div>

<footer class="footer mt-auto">
	<div class="d-flex justify-content-center pb-1 pt-3 border-top">
		<p>ℹ️ {t('source')} <a href={config.originalSiteUrl}>{config.originalSiteName}</a></p>
	</div>
</footer>
