<script lang="ts">
import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
import type { EntryInterest } from "#lib/db.ts";

let { interest }: { interest: EntryInterest } = $props();
</script>

{#if interest === "neutral"}
	<span>Neutral</span>
{:else}
	<span
		class={[
			"flex items-center gap-1 font-medium capitalize",
			interest === "high" ? "text-high" : "text-low",
		]}
	>
		{#if interest === "high"}
			<ArrowUpIcon class="size-4" />
		{:else}
			<ArrowDownIcon class="size-4" />
		{/if}
		{interest}
	</span>
{/if}
