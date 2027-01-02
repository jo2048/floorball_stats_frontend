<script lang="ts">
	import { goto } from '$app/navigation';
	import TeamSelect from '#lib/components/TeamSelect.svelte';
	import { Season } from '#lib/model/season.ts';
	import { teamView } from '#lib/state/views.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { children } = $props();

	const seasons = Season.getSeasonsSorted();
	teamView.seasonId ??= (Season.getCurrentSeason() ?? seasons[0])?.id ?? null;

	function show() {
		goto(`/teams/${teamView.teamId}?season=${teamView.seasonId}`);
	}
</script>

<div class="page">
	<div class="main-div">
		<div class="row g-2 align-items-end">
			<div class="col-xl-2">
				<label for="team-season">{t('season')}</label>
				<select class="form-select" id="team-season" bind:value={teamView.seasonId}>
					{#each seasons as season (season.id)}
						<option value={season.id}>{season.getNameFormatted()}</option>
					{/each}
				</select>
			</div>
			<TeamSelect id="team" seasonId={teamView.seasonId!} bind:clubId={teamView.clubId} bind:teamId={teamView.teamId} />
			<div class="col-xl-auto">
				<button type="button" class="btn btn-primary" disabled={teamView.teamId == null} onclick={show}>
					{t('showTeam')}
				</button>
			</div>
		</div>
	</div>
	{@render children()}
</div>
