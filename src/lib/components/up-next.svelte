<script lang="ts">
import { flip } from "svelte/animate";
import EntryRow from "#lib/components/entry-row.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import StatusIcon from "#lib/components/status-icon.svelte";
import type { DbEntry } from "#lib/db.ts";
import { duration } from "#lib/motion.ts";
import { byPriority } from "#lib/priority.ts";

type Props = {
	entries: DbEntry[];
	unit: string | null;
	selectedId: number | null;
	onSelect: (id: number) => void;
};

let { entries, unit, selectedId, onSelect }: Props = $props();

const active = $derived(
	byPriority(entries.filter((e) => e.status === "active")),
);
const pending = $derived(
	byPriority(entries.filter((e) => e.status === "pending")),
);
</script>

{#snippet row(entry: DbEntry, position: number | null)}
	<EntryRow {entry} selected={entry.id === selectedId} {onSelect}>
		{#snippet lead()}
			<!-- Every row has the width of the widest position, and at least of the symbol. -->
			<span
				class="flex shrink-0 justify-end font-medium text-muted tabular-nums"
				style:width="max(1rem, {String(pending.length).length}ch)"
			>
				{#if position}
					{position}
				{:else}
					<StatusIcon status={entry.status} />
				{/if}
			</span>
		{/snippet}
		<span class="w-20 text-right text-muted tabular-nums">{entry.duration} {unit}</span>
		<span class="w-14">
			{#if entry.interest !== "neutral"}
				<InterestLabel interest={entry.interest} />
			{/if}
		</span>
	</EntryRow>
{/snippet}

{#if active.length > 0}
	<h2 class="mb-1 text-xs font-medium text-muted">In progress</h2>
	<ul class="-mx-2 mb-6 divide-y divide-line">
		{#each active as entry (entry.id)}
			<li animate:flip={{ duration: duration(200) }}>{@render row(entry, null)}</li>
		{/each}
	</ul>
{/if}
{#if pending.length > 0}
	<h2 class="mb-1 text-xs font-medium text-muted">Up next</h2>
	<ol class="-mx-2 divide-y divide-line">
		{#each pending as entry, i (entry.id)}
			<li animate:flip={{ duration: duration(200) }}>{@render row(entry, i + 1)}</li>
		{/each}
	</ol>
{:else if active.length === 0}
	<p class="py-16 text-center text-muted">
		Nothing is waiting. Add an entry to see what to start next.
	</p>
{/if}
