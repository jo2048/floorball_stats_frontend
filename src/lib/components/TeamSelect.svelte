<script lang="ts">
	import { Season } from '#lib/model/season.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let {
		id,
		seasonId,
		clubId = $bindable(),
		teamId = $bindable()
	}: { id: string; seasonId: number; clubId: number | null; teamId: number | null } = $props();

	// Keep the current choice if it exists in the new list, otherwise take the first entry
	const pick = (list: { id: number }[], current: number | null) =>
		list.some((e) => e.id === current) ? current : (list[0]?.id ?? null);

	// An answer arriving after the season or the club has changed must not change the choice
	const clubs = $derived.by(() => {
		const asked = seasonId;
		return Season.getClubsBySeason(asked).then((list) => {
			if (asked === seasonId) clubId = pick(list ?? [], clubId);
			return list ?? [];
		});
	});
	const teams = $derived.by(() => {
		const season = seasonId;
		const club = clubId;
		if (club == null) return Promise.resolve([]);
		return Season.getTeamsBySeasonAndClub(season, club).then((list) => {
			if (season === seasonId && club === clubId) teamId = pick(list ?? [], teamId);
			return list ?? [];
		});
	});
</script>

<div class="col-xl-3">
	<label for="{id}-club">{t('club')}</label>
	<select class="form-select" id="{id}-club" bind:value={clubId}>
		{#await clubs then list}
			{#each list as club (club.id)}
				<option value={club.id}>{club.name}</option>
			{/each}
		{/await}
	</select>
</div>
<div class="col-xl-4">
	<label for="{id}-team">{t('team')}</label>
	<select class="form-select" id="{id}-team" bind:value={teamId}>
		{#await teams then list}
			{#each list as team (team.id)}
				<option value={team.id}>{team.getNameFormatted()}</option>
			{/each}
		{/await}
	</select>
</div>
