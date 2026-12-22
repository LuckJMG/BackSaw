<script lang="ts">
import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
import ListFilterIcon from "@lucide/svelte/icons/list-filter";
import SearchIcon from "@lucide/svelte/icons/search";
import XIcon from "@lucide/svelte/icons/x";
import { slide } from "svelte/transition";
import EntryFilters from "#lib/components/entry-filters.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import Pagination from "#lib/components/pagination.svelte";
import RatingChip from "#lib/components/rating-chip.svelte";
import RunCount from "#lib/components/run-count.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { formatDate } from "#lib/dates.ts";
import { type DbEntry, isEnded } from "#lib/db.ts";
import {
	countFilters,
	type Filters,
	matchesFilters,
	NO_FILTERS,
} from "#lib/filters.ts";
import { duration } from "#lib/motion.ts";
import { endedRuns, shownStatus } from "#lib/runs.ts";
import { followOpen, stepTarget } from "#lib/selection.ts";
import { nextSort, type Sort, type SortKey, sortEntries } from "#lib/sort.ts";

type Props = {
	entries: DbEntry[];
	unit: string | null;
	selectedId: number | null;
	onSelect: (id: number) => void;
};

let { entries, unit, selectedId, onSelect }: Props = $props();

const PER_PAGE = 20;

// The columns with `fold` do not fit next to the open entry.
const COLUMNS: { key: SortKey; label: string; class: string }[] = [
	{ key: "title", label: "Title", class: "w-full max-w-0 px-2 text-left" },
	{ key: "status", label: "Status", class: "px-2 text-left" },
	{
		key: "score",
		label: "Score",
		class: "fold text-right @2xl:unfold",
	},
	{
		key: "duration",
		label: "Duration",
		class: "fold text-right @2xl:unfold",
	},
	{
		key: "interest",
		label: "Interest",
		class: "fold text-left @2xl:unfold",
	},
	{
		key: "added",
		label: "Added",
		class: "fold text-right @3xl:unfold",
	},
	{
		key: "started",
		label: "Started",
		class: "fold text-right @5xl:unfold",
	},
	{
		key: "ended",
		label: "Ended",
		class: "fold text-right @3xl:unfold",
	},
	{ key: "rating", label: "Rating", class: "px-2 text-center" },
];

let query = $state("");
let filters = $state.raw(NO_FILTERS);
let filtersOpen = $state(false);
let sort = $state<Sort | null>({ key: "title", desc: false });
let page = $state(1);

const rows = $derived(
	sortEntries(
		entries.filter(
			(e) =>
				matchesFilters(e, filters) &&
				e.title.toLowerCase().includes(query.trim().toLowerCase()),
		),
		sort,
	),
);
const filterCount = $derived(countFilters(filters));
const lastPage = $derived(Math.max(1, Math.ceil(rows.length / PER_PAGE)));
const shownPage = $derived(Math.min(page, lastPage));

function setFilters(next: Filters) {
	filters = next;
	page = 1;
}
</script>

<svelte:window
	onkeydown={(e) => {
		const next = stepTarget(e, rows.map((entry) => entry.id), selectedId);
		if (next === null) return;
		page = Math.floor(rows.findIndex((entry) => entry.id === next) / PER_PAGE) + 1;
		onSelect(next);
	}}
/>

<div class="mb-2 flex gap-2">
	<div class="relative flex-1">
		<SearchIcon class="pointer-events-none absolute top-2 left-2.5 size-4 text-muted" />
		<input
			type="search"
			class="field pl-8"
			placeholder="Search"
			aria-label="Search by title"
			bind:value={query}
			oninput={() => (page = 1)}
		/>
	</div>
	{#if filterCount > 0}
		<button type="button" class="btn btn-ghost" onclick={() => setFilters(NO_FILTERS)}>
			<XIcon />
			Clear filters
		</button>
	{/if}
	<button
		type="button"
		class="btn btn-outline aria-expanded:bg-selected"
		aria-expanded={filtersOpen}
		onclick={() => (filtersOpen = !filtersOpen)}
	>
		<ListFilterIcon />
		Filter{filterCount > 0 ? ` (${filterCount})` : ""}
	</button>
</div>
{#if filtersOpen}
	<div transition:slide={{ duration: duration(150) }}>
		<EntryFilters {filters} {unit} onChange={setFilters} />
	</div>
{/if}

<!-- The rows reach 8 px past the content, so that their background has space around the text. -->
<div class="-mx-2">
<table class="w-full whitespace-nowrap">
	<thead>
		<tr class="border-b">
			{#each COLUMNS as column (column.key)}
				{const active = $derived(sort?.key === column.key ? sort : null)}
				<th
					class={["h-8", column.class]}
					aria-sort={active ? (active.desc ? "descending" : "ascending") : "none"}
				>
					<button
						type="button"
						class="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-text"
						onclick={() => {
							sort = nextSort(sort, column.key);
							page = 1;
						}}
					>
						{column.label}
						{#if active}
							{#if active.desc}
								<ArrowDownIcon class="size-3" />
							{:else}
								<ArrowUpIcon class="size-3" />
							{/if}
						{/if}
					</button>
				</th>
			{/each}
		</tr>
	</thead>
	<tbody class="divide-y divide-line">
		{#each rows.slice((shownPage - 1) * PER_PAGE, shownPage * PER_PAGE) as entry (entry.id)}
			<!-- The title button gives keyboard access to the same action. -->
			<tr
				class={["h-10 cursor-pointer", entry.id === selectedId ? "bg-selected" : "hover:bg-hover"]}
				onclick={() => onSelect(entry.id)}
			>
				{#each COLUMNS as column (column.key)}
					<td class={column.class}>
						{#if column.key === "title"}
							<button
								type="button"
								class="flex w-full scroll-my-12 gap-2 text-left font-medium"
								data-entry
								{@attach followOpen(() => entry.id === selectedId)}
								aria-pressed={entry.id === selectedId}
							>
								<span class="truncate">{entry.title}</span>
								<RunCount count={endedRuns(entry).length} />
							</button>
						{:else if column.key === "status"}
							<StatusLabel status={shownStatus(entry)} />
						{:else if column.key === "score"}
							<span class="text-muted tabular-nums">{entry.score}</span>
						{:else if column.key === "duration"}
							<span class="text-muted tabular-nums">{entry.duration} {unit}</span>
						{:else if column.key === "interest"}
							{#if entry.interest !== "neutral" && !isEnded(entry.status)}
								<InterestLabel interest={entry.interest} />
							{/if}
						{:else if column.key !== "rating"}
							{const date = $derived(entry[column.key])}
							<span class="text-muted tabular-nums">{date ? formatDate(date) : ""}</span>
						{:else if entry.rating}
							<RatingChip rating={entry.rating} />
						{/if}
					</td>
				{/each}
			</tr>
		{:else}
			<tr>
				<td colspan={COLUMNS.length} class="py-16 text-center text-muted">
					{entries.length === 0 ? "This backlog is empty." : "No entry matches."}
				</td>
			</tr>
		{/each}
	</tbody>
</table>
</div>
{#if lastPage > 1}
	<Pagination
		count={rows.length}
		perPage={PER_PAGE}
		bind:page={() => shownPage, (next) => (page = next)}
	/>
{/if}
