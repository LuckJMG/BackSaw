<script lang="ts">
import { tick } from "svelte";
import { flip } from "svelte/animate";
import EntryRow from "#lib/components/entry-row.svelte";
import RatingChip from "#lib/components/rating-chip.svelte";
import type { DbEntry } from "#lib/db.ts";
import { duration } from "#lib/motion.ts";
import { moveInRanking, rankedIds, splitByRank } from "#lib/ranking.ts";
import {
	focusedEntry,
	moveFocus,
	stepTarget,
	tabStop,
	titleOf,
} from "#lib/selection.ts";

type Props = {
	entries: DbEntry[];
	selectedId: number | null;
	onSelect: (id: number) => void;
	// Asks the questions that place these entries.
	onPlace: (ids: number[]) => void;
	// The new order of the ranking, after the user moves an entry by hand.
	onMove: (ids: number[]) => void;
};

let { entries, selectedId, onSelect, onPlace, onMove }: Props = $props();

// More of them would hide the ranking, which goes below.
const UNPLACED_SHOWN = 3;
const DRAG_START = 4;
// Near the edges of the list, a drag also scrolls it.
const SCROLL_EDGE = 48;
const SCROLL_STEP = 8;

const groups = $derived(splitByRank(entries));
const unplaced = $derived(groups.unplaced);
const shownIds = $derived(new Set(groups.placed.map((e) => e.id)));
const ranking = $derived(rankedIds(entries));
// The order during a drag. The drop saves it.
let draggedOrder = $state.raw<number[] | null>(null);
const placed = $derived(
	draggedOrder
		? draggedOrder.flatMap((id) => groups.placed.find((e) => e.id === id) ?? [])
		: groups.placed,
);

let showsAll = $state(false);
const shownUnplaced = $derived(
	showsAll ? unplaced : unplaced.slice(0, UNPLACED_SHOWN),
);
const ids = $derived([...shownUnplaced, ...placed].map((e) => e.id));
let focusedId = $state<number | null>(null);
const stopId = $derived(tabStop(ids, selectedId, focusedId));
// The row that moves passes over the others.
let movedId = $state<number | null>(null);

type Item =
	| { key: number; entry: DbEntry; position: number | null; last: boolean }
	| { key: string };
const items = $derived<Item[]>([
	...(unplaced.length > 0
		? [
				{ key: "unplaced" },
				...shownUnplaced.map((entry, i) => ({
					key: entry.id,
					entry,
					position: null,
					last: i === shownUnplaced.length - 1,
				})),
			]
		: []),
	...(unplaced.length > UNPLACED_SHOWN ? [{ key: "more" }] : []),
	// Alone, the group is the whole view and needs no title.
	...(unplaced.length > 0 && placed.length > 0 ? [{ key: "ranking" }] : []),
	...placed.map((entry, i) => ({
		key: entry.id,
		entry,
		position: i + 1,
		last: i === placed.length - 1,
	})),
]);

let list = $state<HTMLElement>();
let pressed: { id: number; y: number } | null = null;
let pointerY = 0;
let isDragging = $state(false);
let scrolling = 0;
// The browser sends a click after a drag, and it must not select the entry.
let wasDragged = false;

const move = (id: number, position: number) =>
	moveInRanking(
		draggedOrder ?? ranking,
		shownIds,
		id,
		Math.max(0, Math.min(position, placed.length - 1)),
	);

function drag(e: PointerEvent) {
	if (!pressed) return;
	pointerY = e.clientY;
	if (!isDragging) {
		if (Math.abs(pointerY - pressed.y) < DRAG_START) return;
		isDragging = true;
		wasDragged = true;
		movedId = pressed.id;
		scrolling = requestAnimationFrame(scrollNearEdge);
	}
	moveToPointer();
}

function moveToPointer() {
	const first = list?.querySelector<HTMLElement>("[data-placed]");
	if (!pressed || !list || !first) return;
	// All rows have the same height. Their own boxes move during an animation.
	const offset = pointerY - list.getBoundingClientRect().top - first.offsetTop;
	draggedOrder = move(pressed.id, Math.floor(offset / first.offsetHeight));
}

function scrollNearEdge() {
	const scroller = list?.closest("main");
	if (!isDragging || !scroller) return;
	const { top, bottom } = scroller.getBoundingClientRect();
	if (pointerY < top + SCROLL_EDGE) scroller.scrollBy(0, -SCROLL_STEP);
	else if (pointerY > bottom - SCROLL_EDGE) scroller.scrollBy(0, SCROLL_STEP);
	moveToPointer();
	scrolling = requestAnimationFrame(scrollNearEdge);
}

function drop() {
	cancelAnimationFrame(scrolling);
	if (draggedOrder) onMove(draggedOrder);
	// The click comes before the timeout.
	setTimeout(() => (wasDragged = false));
	pressed = null;
	isDragging = false;
	draggedOrder = null;
}

async function moveWithKeys(e: KeyboardEvent, id: number, position: number) {
	const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
	if (!e.altKey || !step) return;
	e.preventDefault();
	movedId = id;
	onMove(move(id, position - 1 + step));
	// The move in the document takes the focus away.
	await tick();
	titleOf(id)?.focus();
}

$effect(() => () => cancelAnimationFrame(scrolling));
</script>

<svelte:window
	onpointermove={drag}
	onpointerup={drop}
	onpointercancel={drop}
	onkeydown={(e) => {
		const next = stepTarget(e, ids, selectedId);
		if (next !== null) onSelect(next);
	}}
/>

{#snippet row(entry: DbEntry, position: number | null)}
	<EntryRow
		{entry}
		compact
		selected={entry.id === selectedId}
		isTabStop={entry.id === stopId}
		onSelect={(id) => {
			if (!wasDragged) onSelect(id);
		}}
	>
		{#snippet lead()}
			<!-- Every row has the width of the widest position. -->
			<span
				class="shrink-0 text-right font-medium text-muted tabular-nums"
				style:width="max(1rem, {String(placed.length).length}ch)"
			>
				{position}
			</span>
		{/snippet}
		<!-- A click on the rating goes to the row below it. -->
		<div class="pointer-events-none relative flex shrink-0 items-center self-stretch bg-inherit">
			{#if position === null}
				<button
					type="button"
					tabindex="-1"
					class="btn btn-outline pointer-events-auto mr-3 bg-surface"
					aria-label="Place {entry.title}"
					onclick={() => {
						movedId = entry.id;
						onPlace([entry.id]);
					}}
				>
					Place
				</button>
			{:else if placed.length > 1 && !isDragging}
				<!-- It covers the end of the title, so that no space stays empty without the pointer. -->
				<div
					data-actions
					class="absolute inset-y-0 right-full flex items-center bg-inherit px-2 *:pointer-events-auto opacity-0 group-hover:opacity-100 group-has-[[data-entry]:focus-visible]:opacity-100 has-focus-visible:opacity-100"
				>
					<button
						type="button"
						tabindex="-1"
						class="btn btn-outline bg-surface"
						aria-label="Place {entry.title} again"
						onclick={() => {
							movedId = entry.id;
							onPlace([entry.id]);
						}}
					>
						Place again
					</button>
				</div>
			{/if}
			<span class="flex w-24 justify-center">
				{#if entry.rating}
					<RatingChip rating={entry.rating} />
				{/if}
			</span>
		</div>
	</EntryRow>
{/snippet}

{#if items.length > 0}
	<!-- One list, so that a row moves from one group to the other. -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
	<ul
		bind:this={list}
		class={["relative -mx-2", isDragging && "select-none **:cursor-grabbing"]}
		onfocusin={(e) => {
			if ((e.target as Element).closest("[data-row]"))
				focusedId = focusedEntry(e);
		}}
		onkeydown={(e) => moveFocus(e, ids, selectedId)}
	>
		{#each items as item (item.key)}
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
			<li
				animate:flip={{ duration: duration(200) }}
				data-row={"entry" in item ? "" : undefined}
				data-placed={"entry" in item && item.position ? "" : undefined}
				class={"entry" in item
					? [
							"group",
							!item.last && "border-b border-line",
							item.key === movedId && "relative z-10",
							isDragging && item.key === movedId && "shadow-md",
						]
					: ["px-2", item.key === "ranking" && "pt-6 pb-1"]}
				onpointerdown={(e) => {
					if (e.button === 0 && "entry" in item && item.position)
						pressed = { id: item.key, y: e.clientY };
				}}
				onkeydown={(e) => {
					if ("entry" in item && item.position)
						moveWithKeys(e, item.key, item.position);
				}}
			>
				{#if "entry" in item}
					{@render row(item.entry, item.position)}
				{:else if item.key === "more"}
					<button type="button" class="btn btn-ghost mt-1 ml-4" aria-expanded={showsAll} onclick={() => (showsAll = !showsAll)}>
						{showsAll ? "Show fewer" : `Show ${unplaced.length - UNPLACED_SHOWN} more`}
					</button>
				{:else if item.key === "ranking"}
					<h2 class="text-xs font-medium text-muted">Ranking</h2>
				{:else}
					<div class="flex min-h-8 items-center justify-between pb-1">
						<h2 class="text-xs font-medium text-muted">Not placed yet</h2>
						{#if unplaced.length > 1}
							<button type="button" class="btn btn-outline" onclick={() => onPlace(unplaced.map((e) => e.id))}>
								Place all {unplaced.length}
							</button>
						{/if}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	{#if placed.length === 0}
		<p class="py-8 text-center text-muted">
			Place an entry to start your ranking. The next ones ask you which one is better.
		</p>
	{/if}
{:else}
	<p class="py-16 text-center text-muted">
		Entries come here when you finish, complete, or drop them, so that you can order them from best to worst.
	</p>
{/if}
