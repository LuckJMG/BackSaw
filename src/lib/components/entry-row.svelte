<script lang="ts">
import type { Snippet } from "svelte";
import RunCount from "#lib/components/run-count.svelte";
import { type DbEntry, isEnded } from "#lib/db.ts";
import { now } from "#lib/now.svelte.ts";
import { isRaised } from "#lib/priority.ts";
import { futureRelease } from "#lib/release.ts";
import { followOpen } from "#lib/selection.ts";
import { firstSentence } from "#lib/text.ts";

type Props = {
	entry: DbEntry;
	runCount?: number;
	// How many entries wait until this one ends.
	waitingCount?: number;
	// Without the review, so the row has the height of the other lists.
	compact?: boolean;
	selected: boolean;
	// The last row of a group has no line below it.
	last: boolean;
	// Tab reaches only one row of a list.
	isTabStop: boolean;
	onSelect: (id: number) => void;
	// What goes before the title: a symbol or a position.
	lead?: Snippet;
	children: Snippet;
};

let {
	entry,
	runCount = 0,
	waitingCount = 0,
	compact = false,
	selected,
	last,
	isTabStop,
	onSelect,
	lead,
	children,
}: Props = $props();

// A save makes a new `entry`, and only a new review must run the parser again.
const review = $derived(entry.review);
const hasReview = $derived(isEnded(entry.status) && !compact);
const extract = $derived(review && firstSentence(review));
</script>

<!-- The button covers the whole row. -->
<div
	data-selected={selected || undefined}
	class={[
		"relative flex items-center gap-3 px-2",
		// An ended entry can have a review, and all rows of a list have the same height.
		hasReview ? "h-13" : "h-10",
		// The line is part of the height.
		!last && "border-b",
		selected ? "bg-selected" : "bg-surface hover:bg-hover",
	]}
>
	{@render lead?.()}
	<div class="min-w-0 flex-1">
		<button
			type="button"
			class="flex w-full scroll-my-12 gap-2 text-left font-medium after:absolute after:inset-0"
			data-entry={entry.id}
			tabindex={isTabStop ? 0 : -1}
			{@attach followOpen(() => selected)}
			aria-pressed={selected}
			onclick={() => onSelect(entry.id)}
		>
			<span class="truncate">{entry.title}</span>
			<RunCount count={runCount} />
			{#if waitingCount > 0}
				<span class="shrink-0 font-normal text-muted tabular-nums">+{waitingCount} more</span>
			{/if}
			<!-- Before the release, its date already says it, and nothing changes its place. -->
			{#if !isEnded(entry.status) && !futureRelease(entry, now.day)}
				{#if entry.missing && entry.status === "pending"}
					<span class="hidden shrink-0 font-normal text-muted @xl:inline">Don't have it</span>
				{/if}
				{#if isRaised(entry)}
					<span class="hidden shrink-0 font-normal text-muted tabular-nums @xl:inline">Recommended by {entry.recommenders.length}</span>
				{/if}
			{/if}
		</button>
		{#if hasReview && review}
			<p class="truncate text-xs text-muted">{extract}</p>
		{/if}
	</div>
	{@render children()}
</div>
