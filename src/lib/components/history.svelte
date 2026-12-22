<script lang="ts">
import EntryRow from "$lib/components/entry-row.svelte";
import RatingChip from "$lib/components/rating-chip.svelte";
import RunCount from "$lib/components/run-count.svelte";
import StatusLabel from "$lib/components/status-label.svelte";
import { formatDate } from "$lib/dates";
import type { DbEntry } from "$lib/db";
import { asEnded, endedRuns } from "$lib/runs";
import { sortEntries } from "$lib/sort";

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
</script>

{#if ended.length > 0}
	<ul class="-mx-2 divide-y divide-line">
		{#each ended as entry (entry.id)}
			<li>
				<EntryRow {entry} selected={entry.id === selectedId} {onSelect}>
					<RunCount count={counts.get(entry.id) ?? 0} />
					<span class="hidden w-28 @xl:block"><StatusLabel status={entry.status} /></span>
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
