<script lang="ts">
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import PlayIcon from "@lucide/svelte/icons/play";
import { flip } from "svelte/animate";
import { slide } from "svelte/transition";
import ChoiceGroup, { FEW_NAMES } from "#lib/components/choice-group.svelte";
import EntryRow from "#lib/components/entry-row.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import Menu from "#lib/components/menu.svelte";
import StatusIcon from "#lib/components/status-icon.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import {
	type DbEntry,
	ENTRY_STATUSES,
	type EntryStatus,
	STATUS_LABELS,
} from "#lib/db.ts";
import { type Choice, matchesTags } from "#lib/filters.ts";
import { refocus } from "#lib/focus.ts";
import { duration } from "#lib/motion.ts";
import { now } from "#lib/now.svelte.ts";
import { Order } from "#lib/order.ts";
import { byPriority, whyUnranked } from "#lib/priority.ts";
import { futureRelease, nextRelease, sayRelease } from "#lib/release.ts";
import {
	durationWidth,
	formatDuration,
	formatScore,
	scoreDigits,
} from "#lib/score.ts";
import {
	besideGone,
	focusedEntry,
	moveFocus,
	stepTarget,
	tabStop,
	titleOf,
} from "#lib/selection.ts";

type Props = {
	entries: DbEntry[];
	unit: string | null;
	selectedId: number | null;
	onSelect: (id: number) => void;
	onStatus: (id: number, status: EntryStatus) => void;
	// The tags of the entries of this view, and the ones that filter it.
	tags: string[];
	choice: Choice<string>;
	filtersOpen: boolean;
	onChoose: (choice: Choice<string>) => void;
};

let {
	entries,
	unit,
	selectedId,
	onSelect,
	onStatus,
	tags,
	choice,
	filtersOpen,
	onChoose,
}: Props = $props();

const active = $derived(
	byPriority(entries.filter((e) => e.status === "active")),
);
const order = $derived(new Order(entries));
const pending = $derived(
	byPriority(
		entries.filter((e) => e.status === "pending" && !order.waitsFor(e)),
	),
);
const ranked = $derived(pending.filter((e) => !whyUnranked(e, now.day)));
// First the ones that the user can complete now, and then the releases by date.
const unranked = $derived([
	...pending.filter(
		(e) => whyUnranked(e, now.day) && !futureRelease(e, now.day),
	),
	...pending
		.filter((e) => futureRelease(e, now.day))
		.toSorted((a, b) => (a.released ?? "").localeCompare(b.released ?? "")),
]);
const matches = $derived((e: DbEntry) => matchesTags(e.tags, choice));
// The place among all the entries, which the tags do not change.
const positions = $derived(new Map(ranked.map((e, i) => [e.id, i + 1])));
const items = $derived([
	...group(STATUS_LABELS.active, active.filter(matches)),
	...group("Up next", ranked.filter(matches)),
	...group("Not ranked yet", unranked.filter(matches)),
]);
const shown = $derived([...active, ...ranked, ...unranked].filter(matches));
const ids = $derived(shown.map((entry) => entry.id));
const digits = $derived(scoreDigits(shown.map((entry) => entry.score)));
// The padding of 0.5 rem keeps the score apart.
const durationColumn = $derived(Math.max(5, durationWidth(shown, unit) + 0.5));
let focusedId = $state<number | null>(null);
const stopId = $derived(tabStop(ids, selectedId, focusedId));
// The row that changes its group passes over the others.
let movedId = $state<number | null>(null);

function group(title: string, list: DbEntry[]) {
	if (list.length === 0) return [];
	const rows = list.map((entry, i) => ({
		key: entry.id,
		entry,
		position: positions.get(entry.id) ?? null,
		last: i === list.length - 1,
	}));
	return [{ key: title, title }, ...rows];
}

function setStatus(id: number, status: EntryStatus) {
	const beside = besideGone(ids, [id]);
	movedId = id;
	onStatus(id, status);
	// The used button goes away. The keyboard stays in the row, or goes to the one beside it.
	refocus(() =>
		ids.includes(id)
			? titleOf(id)?.closest("li")?.querySelector("[data-actions] button")
			: titleOf(beside),
	);
}
</script>

<svelte:window
	onkeydown={(e) => {
		const next = stepTarget(e, ids, selectedId);
		if (next !== null) onSelect(next);
	}}
/>

<!-- Next to the open entry, which shows the score, this column folds. -->
{#snippet scoreColumn(text: string)}
	<span class="fold w-12 shrink-0 text-right text-muted tabular-nums @xl:unfold @xl:px-0"><span>{text}</span></span>
{/snippet}

{#snippet row(entry: DbEntry, position: number | null, last: boolean)}
	{const release = $derived(nextRelease(entry, now.day))}
	<EntryRow {entry} waitingCount={order.countWaiting(entry.id)} selected={entry.id === selectedId} {last} isTabStop={entry.id === stopId} {onSelect}>
		{#snippet lead()}
			<!-- Every row has the width of the widest position, and at least of the symbol. -->
			<span
				class="flex shrink-0 justify-end font-medium text-muted tabular-nums"
				style:width="max(1rem, {String(ranked.length).length}ch)"
			>
				{#if position}
					{position}
				{:else}
					<StatusIcon status={entry.status} />
				{/if}
			</span>
		{/snippet}
		<!-- A click on these values goes to the row below them. -->
		<div class="pointer-events-none relative flex shrink-0 items-center self-stretch bg-inherit">
			<!-- It covers the end of the title, so that no space stays empty without the pointer. -->
			<div
				data-actions
				class="absolute inset-y-0 right-full mr-3 flex items-center bg-inherit pl-2 *:pointer-events-auto row-control has-aria-expanded:opacity-100"
			>
				{#if entry.status === "pending"}
					<button
						type="button"
						tabindex="-1"
						class="btn btn-outline"
						aria-label="Start {entry.title}"
						onclick={() => setStatus(entry.id, "active")}
					>
						<PlayIcon />
						Start
					</button>
				{:else}
					<Menu
						label="Status"
						value={entry.status}
						options={ENTRY_STATUSES}
						onPick={(status) => setStatus(entry.id, status)}
						triggerProps={{ tabindex: -1, class: "btn btn-outline", "aria-label": `Status of ${entry.title}` }}
					>
						{#snippet render(status)}
							<StatusLabel {status} />
						{/snippet}
						Status
						<ChevronDownIcon />
					</Menu>
				{/if}
			</div>
			{#if entry.status === "pending"}
				<span class="whitespace-nowrap text-muted tabular-nums">{whyUnranked(entry, now.day)}</span>
			{:else if release}
				<!-- Only what the user can do today stands out. -->
				<span class={["whitespace-nowrap tabular-nums", release === now.day ? "font-medium" : "text-muted"]}>
					{sayRelease(release, now.day)}
				</span>
			{/if}
			{@render scoreColumn(formatScore(entry.score, digits))}
			<span class="pl-2 text-right whitespace-nowrap text-muted tabular-nums" style:min-width="{durationColumn}rem">{formatDuration(entry.duration, unit)}</span>
		</div>
		<span class="w-14">
			{#if entry.interest !== "neutral"}
				<InterestLabel interest={entry.interest} />
			{/if}
		</span>
	</EntryRow>
{/snippet}

{#snippet tag(name: string)}
	<span class="block max-w-48 truncate">{name}</span>
{/snippet}

{#if filtersOpen && tags.length > 0}
	<div class="-mx-2 pb-4" transition:slide={{ duration: duration(150) }}>
		<ChoiceGroup
			label="Tags"
			labelHidden
			few={FEW_NAMES}
			options={tags}
			{choice}
			render={tag}
			{onChoose}
		/>
	</div>
{/if}
{#if items.length > 0}
	<!-- One list, so that a row moves from one group to the other. -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
	<ul
		class="-mx-2"
		onfocusin={(e) => (focusedId = focusedEntry(e))}
		onkeydown={(e) => moveFocus(e, ids, selectedId)}
	>
		{#each items as item (item.key)}
			<li
				animate:flip={{ duration: duration(200) }}
				class={"title" in item
					? "px-2 pt-6 pb-1 first:pt-0"
					: ["group", item.key === movedId && "relative z-10"]}
			>
				{#if "title" in item}
					<div class="flex gap-3 text-xs font-medium text-muted">
						<h2 class="flex-1">{item.title}</h2>
						<!-- The titles of the columns go once, above the first group. -->
						{#if item === items[0]}
							<div class="flex" aria-hidden="true">
								{@render scoreColumn("Score")}
								<span class="pl-2 text-right" style:min-width="{durationColumn}rem">Duration</span>
							</div>
							<span class="w-14" aria-hidden="true"></span>
						{/if}
					</div>
				{:else}
					{@render row(item.entry, item.position, item.last)}
				{/if}
			</li>
		{/each}
	</ul>
{:else if pending.length + active.length > 0}
	<p class="py-16 text-center text-muted">No entry matches these tags.</p>
{:else}
	<p class="py-16 text-center text-muted">
		{#if entries.some((e) => e.status === "pending")}
			Each pending entry goes after one that you dropped. All shows them.
		{:else}
			Nothing is waiting. Add an entry to see what to start next.
		{/if}
	</p>
{/if}
