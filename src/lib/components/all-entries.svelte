<script lang="ts">
import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import ListFilterIcon from "@lucide/svelte/icons/list-filter";
import SearchIcon from "@lucide/svelte/icons/search";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import XIcon from "@lucide/svelte/icons/x";
import { tick } from "svelte";
import { slide } from "svelte/transition";
import Checkbox from "#lib/components/checkbox.svelte";
import EntryFilters from "#lib/components/entry-filters.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import Menu from "#lib/components/menu.svelte";
import Pagination from "#lib/components/pagination.svelte";
import RatingChip from "#lib/components/rating-chip.svelte";
import RunCount from "#lib/components/run-count.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { formatDate } from "#lib/dates.ts";
import {
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInput,
	isEnded,
} from "#lib/db.ts";
import {
	countFilters,
	type Filters,
	matchesFilters,
	NO_FILTERS,
} from "#lib/filters.ts";
import { refocus } from "#lib/focus.ts";
import { duration } from "#lib/motion.ts";
import { endedRuns, shownStatus } from "#lib/runs.ts";
import { formatScore } from "#lib/score.ts";
import { searchTitles } from "#lib/search.ts";
import {
	focusedEntry,
	followOpen,
	moveFocus,
	pick,
	stepTarget,
	tabStop,
} from "#lib/selection.ts";
import { isComposing, MOD, shortcut } from "#lib/shortcuts.ts";
import { nextSort, type Sort, type SortKey, sortEntries } from "#lib/sort.ts";

type Props = {
	entries: DbEntry[];
	unit: string | null;
	selectedId: number | null;
	onSelect: (id: number) => void;
	onChange: (ids: number[], change: Partial<EntryInput>) => void;
	onDelete: (ids: number[]) => void;
	// The view of the backlog keeps these, so that a visit to a different tab does not lose them.
	query: string;
	filters: Filters;
	sort: Sort | null;
	page: number;
};

let {
	entries,
	unit,
	selectedId,
	onSelect,
	onChange,
	onDelete,
	query = $bindable(),
	filters = $bindable(),
	sort = $bindable(),
	page = $bindable(),
}: Props = $props();

const PER_PAGE = 20;

// The columns with `fold` do not fit next to the open entry. The title of a column has the
// width of its widest value, so that a search does not move the columns.
const COLUMNS: {
	key: SortKey;
	label: string;
	class: string;
	titleClass?: string;
}[] = [
	{ key: "title", label: "Title", class: "w-full max-w-0 px-2 text-left" },
	{
		key: "status",
		label: "Status",
		class: "px-2 text-left",
		titleClass: "min-w-24",
	},
	{
		key: "score",
		label: "Score",
		class: "fold text-right @2xl:unfold",
	},
	{
		key: "duration",
		label: "Duration",
		class: "fold text-right @2xl:unfold",
		titleClass: "justify-end",
	},
	{
		key: "interest",
		label: "Interest",
		class: "fold text-left @2xl:unfold",
		titleClass: "min-w-14",
	},
	{
		key: "added",
		label: "Added",
		class: "fold text-right @3xl:unfold",
		titleClass: "min-w-22 justify-end",
	},
	{
		key: "started",
		label: "Started",
		class: "fold text-right @5xl:unfold",
		titleClass: "min-w-22 justify-end",
	},
	{
		key: "ended",
		label: "Ended",
		class: "fold text-right @3xl:unfold",
		titleClass: "min-w-22 justify-end",
	},
	{
		key: "rating",
		label: "Rating",
		class: "px-2 text-center",
		titleClass: "min-w-22 justify-center",
	},
];

let searchInput = $state<HTMLInputElement>();
let filterButton = $state<HTMLButtonElement>();
let filtersOpen = $state(false);

const rows = $derived(
	sortEntries(
		searchTitles(entries, query).filter((e) => matchesFilters(e, filters)),
		sort,
	),
);
// The same decimals in each row, so that the points align.
const scoreDigits = $derived(
	Math.min(
		2,
		Math.max(...entries.map((e) => `${e.score}`.split(".")[1]?.length ?? 0)),
	),
);
// A character needs about 0.5 rem, and `unfold` leaves 6 rem for the text of a column.
const durationLength = $derived(
	Math.max(...entries.map((e) => `${e.duration} ${unit ?? ""}`.length)),
);
const filterCount = $derived(countFilters(filters));
const lastPage = $derived(Math.max(1, Math.ceil(rows.length / PER_PAGE)));
const shownPage = $derived(Math.min(page, lastPage));
const pageRows = $derived(
	rows.slice((shownPage - 1) * PER_PAGE, shownPage * PER_PAGE),
);

const ids = $derived(rows.map((entry) => entry.id));
let focusedId = $state<number | null>(null);
const stopId = $derived(
	tabStop(
		pageRows.map((entry) => entry.id),
		selectedId,
		focusedId,
	),
);

let picked = $state.raw<ReadonlySet<number>>(new Set());
let lastPicked: number | null = null;
// An entry that the filters hide does not change, because the user does not see it.
const chosen = $derived(
	rows.filter((entry) => picked.has(entry.id)).map((entry) => entry.id),
);
const allChosen = $derived(rows.length > 0 && chosen.length === rows.length);

// The search takes the place of the bar with the selection.
const refocusSearch = () => refocus(() => searchInput);

function clearPicked() {
	if (chosen.length > 0) refocusSearch();
	picked = new Set();
	lastPicked = null;
}

// The selection takes the place of the search.
export async function focusSearch() {
	clearPicked();
	await tick();
	searchInput?.select();
}

function changeChosen(change: Partial<EntryInput>) {
	onChange(chosen, change);
	// With a filter, the change can hide all the selected entries.
	refocusSearch();
}

function setFilters(next: Filters) {
	filters = next;
	page = 1;
}
</script>

<svelte:window
	onkeydowncapture={(e) => {
		// Before the open entry, because the selection is the last thing that the user made.
		if (chosen.length === 0 || shortcut(e) !== "Delete") return;
		e.preventDefault();
		onDelete(chosen);
	}}
	onkeydown={(e) => {
		if (isComposing(e)) return;
		const next = stepTarget(e, ids, selectedId);
		const closes = e.key === "Escape" && !e.defaultPrevented && selectedId === null;
		if (closes && !document.querySelector("dialog[open]")) clearPicked();
		if (next === null) return;
		page = Math.floor(rows.findIndex((entry) => entry.id === next) / PER_PAGE) + 1;
		onSelect(next);
	}}
/>

{#snippet actionLabel(text: string)}
	{text}
	<ChevronDownIcon class="hidden @lg:block" />
{/snippet}

{#if chosen.length > 0}
	<!-- It takes the place of the search, and stays in sight while the list scrolls. -->
	<div
		role="group"
		aria-label="Selected entries"
		class="sticky top-0 z-10 -mx-2 -mt-2 flex items-center gap-2 bg-surface p-2"
	>
		<button
			type="button"
			class="btn btn-ghost w-8 px-0"
			aria-label="Clear selection"
			title="Clear selection"
			onclick={clearPicked}
		>
			<XIcon />
		</button>
		<span class="mr-auto font-medium whitespace-nowrap tabular-nums" role="status">
			{chosen.length} selected
		</span>
		<Menu
			label="Status"
			options={ENTRY_STATUSES}
			onPick={(status) => changeChosen({ status })}
			triggerProps={{ class: "btn btn-outline" }}
		>
			{#snippet render(status)}
				<StatusLabel {status} />
			{/snippet}
			{@render actionLabel("Status")}
		</Menu>
		<Menu
			label="Interest"
			options={ENTRY_INTERESTS}
			onPick={(interest) => changeChosen({ interest })}
			triggerProps={{ class: "btn btn-outline" }}
		>
			{#snippet render(interest)}
				<InterestLabel {interest} />
			{/snippet}
			{@render actionLabel("Interest")}
		</Menu>
		<button
			type="button"
			class="btn btn-outline px-2 @lg:px-3"
			aria-label="Delete"
			title="Delete selection (Delete)"
			onclick={() => onDelete(chosen)}
		>
			<Trash2Icon class="text-danger" />
			<span class="hidden @lg:inline">Delete</span>
		</button>
	</div>
{:else}
<div class="mb-2 flex gap-2">
	<div class="relative flex-1">
		<SearchIcon class="pointer-events-none absolute top-2 left-2.5 size-4 text-muted" />
		<input
			type="search"
			class="field pl-8"
			placeholder="Search"
			title="Search ({MOD}+F)"
			bind:this={searchInput}
			aria-label="Search by title"
			bind:value={query}
			oninput={() => (page = 1)}
		/>
	</div>
	{#if filterCount > 0}
		<button
			type="button"
			class="btn btn-ghost"
			onclick={() => {
				setFilters(NO_FILTERS);
				refocus(() => filterButton);
			}}
		>
			<XIcon />
			Clear filters
		</button>
	{/if}
	<button
		bind:this={filterButton}
		type="button"
		class="btn btn-outline aria-expanded:bg-selected"
		aria-expanded={filtersOpen}
		onclick={() => (filtersOpen = !filtersOpen)}
	>
		<ListFilterIcon />
		Filter{filterCount > 0 ? ` (${filterCount})` : ""}
	</button>
</div>
{/if}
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
			<th
				class="w-6 pl-2"
				onclick={() => {
					if (allChosen) clearPicked();
					else picked = new Set(rows.map((entry) => entry.id));
				}}
			>
				<!-- Without rows, a click would check it and select nothing. -->
				{#if rows.length > 0}
					<Checkbox
						checked={allChosen}
						partial={chosen.length > 0 && !allChosen}
						label="Select all {rows.length} entries"
					/>
				{/if}
			</th>
			{#each COLUMNS as column (column.key)}
				{const active = $derived(sort?.key === column.key ? sort : null)}
				<th
					class={["h-8", column.class]}
					aria-sort={active ? (active.desc ? "descending" : "ascending") : "none"}
				>
					<button
						type="button"
						class={[
							"inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-text",
							column.titleClass,
						]}
						style:min-width={column.key === "duration" ? `min(${durationLength / 2}rem, 6rem)` : null}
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
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
	<tbody
		class="divide-y divide-line"
		onfocusin={(e) => (focusedId = focusedEntry(e))}
		onkeydown={(e) => moveFocus(e, ids, selectedId)}
	>
		{#each pageRows as entry (entry.id)}
			<!-- The title button gives keyboard access to the same action. -->
			<tr
				class={[
					"group h-10 cursor-pointer",
					entry.id === selectedId ? "bg-selected" : "hover:bg-hover",
				]}
				onclick={() => onSelect(entry.id)}
			>
				<td
					class="pl-2"
					onmousedown={(e) => {
						// Shift and a click must not select text.
						if (e.shiftKey) e.preventDefault();
					}}
					onclick={(e) => {
						e.stopPropagation();
						picked = pick(picked, ids, entry.id, e.shiftKey ? lastPicked : null);
						lastPicked = entry.id;
					}}
				>
					<Checkbox
						checked={picked.has(entry.id)}
						label="Select {entry.title}"
						tabindex={-1}
						class={[
							chosen.length === 0 &&
								"opacity-0 group-hover:opacity-100 has-focus-visible:opacity-100",
						]}
					/>
				</td>
				{#each COLUMNS as column (column.key)}
					<td class={column.class}>
						{#if column.key === "title"}
							<button
								type="button"
								class="flex w-full scroll-my-12 gap-2 text-left font-medium"
								data-entry={entry.id}
								tabindex={entry.id === stopId ? 0 : -1}
								{@attach followOpen(() => entry.id === selectedId)}
								aria-pressed={entry.id === selectedId}
							>
								<span class="truncate">{entry.title}</span>
								<RunCount count={endedRuns(entry).length} />
							</button>
						{:else if column.key === "status"}
							<StatusLabel status={shownStatus(entry)} />
						{:else if column.key === "score"}
							<span class="text-muted tabular-nums">{formatScore(entry.score, scoreDigits)}</span>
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
				<td colspan={COLUMNS.length + 1} class="py-16 text-center text-muted">
					No entry matches.
				</td>
			</tr>
		{/each}
	</tbody>
</table>
</div>
{#if lastPage > 1}
	<Pagination
		totalPages={lastPage}
		bind:page={() => shownPage, (next) => (page = next)}
	/>
{/if}
