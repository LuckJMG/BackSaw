<script lang="ts">
import EntryRow from "#lib/components/entry-row.svelte";
import RatingChip from "#lib/components/rating-chip.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { formatDate } from "#lib/dates.ts";
import type { DbEntry } from "#lib/db.ts";
import { type HistoryRow, historyYears, yearSummary } from "#lib/history.ts";
import { moveFocus, stepTarget, tabStop } from "#lib/selection.ts";

type Props = {
	entries: DbEntry[];
	selectedId: number | null;
	onSelect: (id: number) => void;
};

let { entries, selectedId, onSelect }: Props = $props();

const years = $derived(historyYears(entries));
const rows = $derived(years.flatMap((year) => year.rows));
const keys = $derived(rows.map((row) => row.key));
// An entry can have a row in several years, so its id does not say which one the user is in.
let lastKey = $state<string | null>(null);
const openKey = $derived.by(() => {
	const open = rows.filter((row) => row.entry.id === selectedId);
	return (open.find((row) => row.key === lastKey) ?? open[0])?.key ?? null;
});
const stopKey = $derived(tabStop(keys, openKey, lastKey));

function open({ key, entry }: HistoryRow) {
	const isOtherYear = entry.id === selectedId && key !== openKey;
	lastKey = key;
	// The entry is already open, and a second selection would close it.
	if (!isOtherYear) onSelect(entry.id);
}
</script>

<svelte:window
	onkeydown={(e) => {
		const next = stepTarget(e, keys, openKey);
		const row = rows.find((row) => row.key === next);
		if (row) open(row);
	}}
/>

{#if rows.length > 0}
	<!-- svelte-ignore a11y_no_static_element_interactions (keys come from the buttons) -->
	<div onkeydown={(e) => moveFocus(e, keys, openKey)}>
		{#each years as year (year.year)}
			<section class="pt-6 first:pt-0">
				<div class="flex justify-between gap-3 pb-1 text-xs font-medium text-muted tabular-nums">
					<h2 class="text-text">{year.year ?? "No date"}</h2>
					<span class="font-normal">{yearSummary(year)}</span>
				</div>
				<ul class="-mx-2">
					{#each year.rows as row, i (row.key)}
						{const { entry, key, runCount } = $derived(row)}
						<li onfocusin={() => (lastKey = key)}>
							<EntryRow
								{entry}
								{runCount}
								selected={key === openKey}
								last={i === year.rows.length - 1}
								isTabStop={key === stopKey}
								onSelect={() => open(row)}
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
			</section>
		{/each}
	</div>
{:else}
	<p class="py-16 text-center text-muted">
		Entries come here when you finish, complete, or drop them.
	</p>
{/if}
