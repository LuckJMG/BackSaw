<script lang="ts">
import EntryRow from "#lib/components/entry-row.svelte";
import RatingChip from "#lib/components/rating-chip.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { formatDate } from "#lib/dates.ts";
import type { DbEntry } from "#lib/db.ts";
import { asEnded, endedRuns } from "#lib/runs.ts";
import {
	focusedEntry,
	moveFocus,
	stepTarget,
	tabStop,
} from "#lib/selection.ts";
import { sortEntries } from "#lib/sort.ts";

type Props = {
	entries: DbEntry[];
	selectedId: number | null;
	onSelect: (id: number) => void;
};

let { entries, selectedId, onSelect }: Props = $props();

const counts = $derived(
	new Map(entries.map((e) => [e.id, endedRuns(e).length])),
);
// Entries without an end date go last, and the last added one goes first.
const ended = $derived(
	sortEntries(entries.flatMap((e) => asEnded(e) ?? []).toReversed(), {
		key: "ended",
		desc: true,
	}),
);
const ids = $derived(ended.map((entry) => entry.id));
let focusedId = $state<number | null>(null);
const stopId = $derived(tabStop(ids, selectedId, focusedId));
</script>

<svelte:window
	onkeydown={(e) => {
		const next = stepTarget(e, ids, selectedId);
		if (next !== null) onSelect(next);
	}}
/>

{#if ended.length > 0}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
	<ul
		class="-mx-2 divide-y divide-line"
		onfocusin={(e) => (focusedId = focusedEntry(e))}
		onkeydown={(e) => moveFocus(e, ids, selectedId)}
	>
		{#each ended as entry (entry.id)}
			<li>
				<EntryRow
					{entry}
					runCount={counts.get(entry.id)}
					selected={entry.id === selectedId}
					isTabStop={entry.id === stopId}
					{onSelect}
				>
					<!-- The negative margin takes away the gap of the row while the column is folded. -->
					<span class="fold -ml-3 w-28 shrink-0 @xl:unfold @xl:ml-0 @xl:px-0">
						<StatusLabel status={entry.status} />
					</span>
					<span class="w-24 text-right text-muted tabular-nums">
						{entry.ended ? formatDate(entry.ended) : ""}
					</span>
					<span class="flex w-24 justify-center">
						{#if entry.rating}
							<RatingChip rating={entry.rating} />
						{/if}
					</span>
				</EntryRow>
			</li>
		{/each}
	</ul>
{:else}
	<p class="py-16 text-center text-muted">
		Entries come here when you finish, complete, or drop them.
	</p>
{/if}
