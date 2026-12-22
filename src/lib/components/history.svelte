<script lang="ts">
import EntryRow from "$lib/components/entry-row.svelte";
import RatingChip from "$lib/components/rating-chip.svelte";
import StatusLabel from "$lib/components/status-label.svelte";
import { type DbEntry, isEnded } from "$lib/db";

type Props = {
	entries: DbEntry[];
	selectedId: number | null;
	onSelect: (id: number) => void;
};

let { entries, selectedId, onSelect }: Props = $props();

// Entries have no end date yet, so the last added one goes first.
const ended = $derived(entries.filter((e) => isEnded(e.status)).toReversed());
</script>

{#if ended.length > 0}
	<ul class="divide-y divide-line">
		{#each ended as entry (entry.id)}
			<EntryRow {entry} selected={entry.id === selectedId} {onSelect}>
				<span class="hidden w-28 @xl:block"><StatusLabel status={entry.status} /></span>
				<span class="flex w-24 justify-center">
					{#if entry.rating}
						<RatingChip rating={entry.rating} />
					{/if}
				</span>
			</EntryRow>
		{/each}
	</ul>
{:else}
	<p class="py-16 text-center text-muted">
		Entries come here when you finish, complete, or drop them.
	</p>
{/if}
