<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
</script>

<div class="d-flex justify-content-center my-3">
	<div class="spinner-border loading-spinner" role="status">
		<span class="visually-hidden">{t('loading')}</span>
	</div>
</div>
