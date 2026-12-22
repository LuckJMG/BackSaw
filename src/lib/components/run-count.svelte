<script lang="ts">
let { count }: { count: number } = $props();
</script>

{#if count > 1}
	<span class="font-normal text-muted tabular-nums" title="Ended {count} times">×{count}</span>
{/if}
