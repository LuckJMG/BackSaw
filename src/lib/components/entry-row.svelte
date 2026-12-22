<script lang="ts">
import type { Snippet } from "svelte";
import { type DbEntry, isEnded } from "$lib/db";
import { firstSentence } from "$lib/text";

type Props = {
	entry: DbEntry;
	selected: boolean;
	onSelect: (id: number) => void;
	// What goes before the title: a symbol or a position.
	lead?: Snippet;
	children: Snippet;
};

let { entry, selected, onSelect, lead, children }: Props = $props();
</script>

<!-- The button covers the whole row. -->
<div
	class={[
		"relative flex items-center gap-3 px-2",
		// An ended entry can have a review, and all rows of a list have the same height.
		isEnded(entry.status) ? "h-13" : "h-10",
		selected ? "bg-selected" : "bg-surface hover:bg-hover",
	]}
>
	{@render lead?.()}
	<div class="min-w-0 flex-1">
		<button
			type="button"
			class="block w-full truncate text-left font-medium after:absolute after:inset-0"
			aria-pressed={selected}
			onclick={() => onSelect(entry.id)}
		>
			{entry.title}
		</button>
		{#if isEnded(entry.status) && entry.comments}
			<p class="truncate text-xs text-muted">{firstSentence(entry.comments)}</p>
		{/if}
	</div>
	{@render children()}
</div>
