<!-- The teams a player played for, season by season -->
<script lang="ts">
	import { ClubRegistry, getClubLogo } from '#lib/model/club.ts';
	import type { TeamSpell } from '#lib/model/player_history.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { spells }: { spells: TeamSpell[] } = $props();
</script>

<div class="main-div">
	<h5>{t('teamHistory')}</h5>
	<div class="table-responsive">
		<table class="table table-sm align-middle m-0">
			<thead>
				<tr>
					<th>{t('season')}</th>
					<th>{t('team')}</th>
					<th class="text-end">{t('shirtNumber')}</th>
					<th class="text-end">{t('gamesPlayed')}</th>
					<th class="text-end">{t('goals')}</th>
					<th class="text-end">{t('assists')}</th>
				</tr>
			</thead>
			<tbody>
				{#each spells as spell (`${spell.season?.id} ${spell.teamId}`)}
					{const logo = $derived(getClubLogo(ClubRegistry.getClubById(spell.clubId)))}
					<tr>
						<td class="text-nowrap">{spell.season?.getNameFormatted() ?? '—'}</td>
						<td>
							<span class="d-flex align-items-center gap-2">
								<span class="logo">
									{#if logo}<img src={logo} alt="" />{/if}
								</span>
								<a href="/teams/{spell.teamId}{spell.season ? `?season=${spell.season.id}` : ''}">{spell.teamName}</a>
							</span>
						</td>
						<td class="text-end">{spell.numbers.join(', ') || '—'}</td>
						<td class="text-end">{spell.gamesPlayed}</td>
						<td class="text-end">{spell.goals}</td>
						<td class="text-end">{spell.assists}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<style>
	.logo {
		width: 28px;
		height: 28px;
		flex-shrink: 0;
	}

	.logo img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
</style>
