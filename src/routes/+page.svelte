<script lang="ts">
    import { getTeamPlayers } from '#lib/model/fetch_player_data.ts';
    import { Player } from '#lib/model/player.ts';
    import { Season } from '#lib/model/season.ts';
    import { reportError } from '#lib/state/errors.svelte.ts';
    import { addToPool, charts, defaultSettings, home, pool, selectedIds } from '#lib/state/views.svelte.ts';
    import { t } from '#lib/i18n/index.svelte.ts';
    import PlayerCard from '#lib/components/PlayerCard.svelte';
    import PlayerSearch from '#lib/components/PlayerSearch.svelte';
    import StatsChart from '#lib/components/StatsChart.svelte';
    import TeamSelect from '#lib/components/TeamSelect.svelte';

    const seasons = Season.getSeasonsSorted();
    home.seasonId ??= (Season.getCurrentSeason() ?? seasons[0])?.id ?? null;

    const selected = $derived([...pool.values()].filter((p) => selectedIds.has(p.id)));
    const canChart = $derived(selected.length > 0 && selected.length <= 20);

    let modal = $state<{ players: Player[] } | null>(null);
    let modalSettings = $state(defaultSettings());

    async function addTeam() {
        const clubId = home.clubId;
        const data = await getTeamPlayers(home.teamId);
        if (!data) return reportError(t('team'));
        for (const entry of data) {
            const player = Player.registerPlayer(entry);
            player.currentClubId = clubId;
            addToPool(player);
        }
    }

    function createChart() {
        charts.push({ id: home.nextChartId++, players: selected, settings: defaultSettings() });
    }

    function displayChart() {
        modalSettings = defaultSettings();
        modal = { players: selected };
    }

    function toggle(id: number) {
        if (selectedIds.has(id)) selectedIds.delete(id);
        else selectedIds.add(id);
    }

    function removeUnselected() {
        for (const id of [...pool.keys()]) if (!selectedIds.has(id)) pool.delete(id);
    }
</script>

<div class="col-12 col-xl-11">
    <div class="main-div">
        <h3>
            {t('searchPlayers')}
            <i class="bi bi-question-circle text-primary fs-5" title={t('searchPlayersHelp')}></i>
        </h3>
        <h5>{t('searchByTeam')}</h5>
        <div class="row g-2 align-items-end">
            <div class="col-xl-2">
                <label for="season-select">{t('season')}</label>
                <select class="form-select" id="season-select" bind:value={home.seasonId}>
                    {#each seasons as season (season.id)}
                        <option value={season.id}>{season.getNameFormatted()}</option>
                    {/each}
                </select>
            </div>
            <TeamSelect id="home" seasonId={home.seasonId} bind:clubId={home.clubId} bind:teamId={home.teamId} />
            <div class="col-xl-3">
                <button type="button" class="btn btn-success" disabled={home.teamId == null} onclick={addTeam}>
                    {t('searchTeamPlayers')}
                </button>
            </div>
        </div>
        <h5 class="mt-3">{t('searchByName')}</h5>
        <PlayerSearch onfound={addToPool} />
    </div>

    <div class="main-div">
        <h3>
            {t('selectTitle')}
            <i class="bi bi-question-circle text-primary fs-5" title={t('selectHelp')}></i>
        </h3>
        <div class="d-flex gap-2 m-3 flex-wrap">
            {#each [...pool.values()] as player (player.id)}
                <PlayerCard {player} selected={selectedIds.has(player.id)} onclick={() => toggle(player.id)} />
            {/each}
        </div>
        <div class="d-flex gap-2 flex-wrap">
            <button type="button" class="btn btn-primary" onclick={() => pool.forEach((_, id) => selectedIds.add(id))}>{t('selectAll')}</button>
            <button type="button" class="btn btn-primary" onclick={() => selectedIds.clear()}>{t('unselectAll')}</button>
            <button type="button" class="btn btn-warning" onclick={removeUnselected}>{t('removeUnselected')}</button>
            {#snippet badge()}
                <span class={['position-absolute top-0 start-100 translate-middle badge rounded-pill', canChart ? 'bg-success' : 'bg-danger']}>
                    {selected.length}
                </span>
            {/snippet}
            <button type="button" class={['btn position-relative d-none d-lg-block', canChart ? 'btn-success' : 'btn-secondary']} disabled={!canChart} onclick={createChart}>
                <i class="bi bi-bar-chart-line"></i> {t('createChart')}
                {@render badge()}
            </button>
            <button type="button" class={['btn position-relative d-lg-none', canChart ? 'btn-success' : 'btn-secondary']} disabled={!canChart} onclick={displayChart}>
                {t('displayChart')}
                {@render badge()}
            </button>
        </div>
    </div>

    <div class="main-div d-none d-lg-block">
        <h3>{t('charts')}</h3>
        {#each charts as entry, index (entry.id)}
            <details class="chart-container m-2" open>
                <summary class="ps-3 pe-2 py-2 d-flex align-items-center">
                    <i class="bi bi-caret-right-fill chevron" aria-hidden="true"></i>&nbsp;
                    {entry.players.slice(0, 3).map((p) => p.getNameFormatted()).join(', ')}{entry.players.length > 3 ? ', ...' : ''}
                    <button type="button" class="btn btn-danger btn-sm ms-auto" onclick={() => charts.splice(index, 1)}>
                        {t('delete')}
                    </button>
                </summary>
                <StatsChart players={entry.players} settings={entry.settings} id="chart-{entry.id}" />
            </details>
        {/each}
    </div>
</div>

{#if modal}
    <div class="modal d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-fullscreen modal-dialog-scrollable">
            <div class="modal-content">
                <div class="modal-header bg-primary-subtle">
                    <h5 class="modal-title fs-5">{t('chart')}</h5>
                    <button type="button" class="btn-close" aria-label={t('close')} onclick={() => (modal = null)}></button>
                </div>
                <div class="modal-body">
                    <div id="chart-modal-body">
                        <StatsChart players={modal.players} settings={modalSettings} id="modal" />
                    </div>
                </div>
            </div>
        </div>
    </div>
{/if}
