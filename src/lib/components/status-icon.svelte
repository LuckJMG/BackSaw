<script lang="ts">
import type { EntryStatus } from "#lib/db.ts";

let { status }: { status: EntryStatus } = $props();
</script>

<!-- The shape tells the status apart without color. -->
<svg
	viewBox="0 0 16 16"
	class="size-4 shrink-0"
	style:color="var(--{status})"
	fill="currentColor"
	aria-hidden="true"
>
	{#if status === "pending" || status === "active"}
		<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.75" />
		{#if status === "active"}
			<path d="M8 4.5a3.5 3.5 0 0 1 0 7z" />
		{/if}
	{:else if status === "completed"}
		<path d="M8 .8l2.2 4.6 5 .7-3.6 3.5.9 5L8 12.2l-4.5 2.4.9-5L.8 6.1l5-.7z" />
	{:else}
		<circle cx="8" cy="8" r="7" />
		<path
			d={status === "finished" ? "M5 8.2l2.1 2.1L11 6" : "M5.75 5.75l4.5 4.5M10.25 5.75l-4.5 4.5"}
			fill="none"
			stroke="var(--surface)"
			stroke-width="1.75"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	{/if}
</svg>
