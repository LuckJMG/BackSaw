<script lang="ts">
import PencilIcon from "@lucide/svelte/icons/pencil";
import PlusIcon from "@lucide/svelte/icons/plus";
import UndoIcon from "@lucide/svelte/icons/undo-2";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { onDestroy, onMount, tick, untrack } from "svelte";
import { cubicOut } from "svelte/easing";
import { fly } from "svelte/transition";
import { changeMessage } from "#lib/change-message.ts";
import AllEntries from "#lib/components/all-entries.svelte";
import BacklogDialog from "#lib/components/backlog-dialog.svelte";
import ConfirmDialog from "#lib/components/confirm-dialog.svelte";
import DeleteBacklogDialog from "#lib/components/delete-backlog-dialog.svelte";
import EntryDialog from "#lib/components/entry-dialog.svelte";
import EntryPanel from "#lib/components/entry-panel.svelte";
import ErrorMessage from "#lib/components/error-message.svelte";
import FilterButtons from "#lib/components/filter-buttons.svelte";
import { isStoredOpen } from "#lib/components/fold-section.svelte";
import History from "#lib/components/history.svelte";
import Ranking from "#lib/components/ranking.svelte";
import RankingDialog from "#lib/components/ranking-dialog.svelte";
import ResizeHandle from "#lib/components/resize-handle.svelte";
import UpNext from "#lib/components/up-next.svelte";
import { type Backlog, type DbEntry, deleteEntries, isEnded } from "#lib/db.ts";
import { saveDraft } from "#lib/drafts.ts";
import { EntryStore } from "#lib/entry-store.svelte.ts";
import { errorText } from "#lib/errors.ts";
import { knownChoice, NO_FILTERS } from "#lib/filters.ts";
import { refocus, returnFocus } from "#lib/focus.ts";
import { duration, finishTransitions, messageMotion } from "#lib/motion.ts";
import { Order, orderNews } from "#lib/order.ts";
import { movePanel } from "#lib/panel-motion.ts";
import { loadWidth, PANEL_MOTION, PANELS } from "#lib/panels.ts";
import { besideGone, shownIds, tabStopTitle, titleOf } from "#lib/selection.ts";
import { isDialogOpen, keyName, MOD, shortcut } from "#lib/shortcuts.ts";
import type { Sort } from "#lib/sort.ts";
import { changeTags, tagNames } from "#lib/tags.ts";

type Props = {
	backlog: Backlog;
	onChanged: (backlog: Backlog) => void;
	onDeleted: () => void;
	// Runs if a field lost its value and this view is not there any more to show it.
	onLost: (backlogId: number, reason: string) => void;
};

let { backlog, onChanged, onDeleted, onLost }: Props = $props();

const VIEWS = ["Up next", "History", "Ranking", "All"] as const;
const ADDED_MS = 4000;
// The time and the curve of the list, so that the list, the panel, and its handle move together.
// After the view closes, the props can already hold the next backlog.
const backlogId = untrack(() => backlog.id);
const store = new EntryStore();
const entries = $derived(store.entries);

let view = $state<(typeof VIEWS)[number]>("Up next");
let selectedId = $state<number | null>(null);
// The position of the earlier run that the open entry shows. Null shows only the current run.
let openRun = $state<number | null>(null);
let expanded = $state(false);
let wasExpanded = $state(false);
let panel = $state<HTMLElement>();
let panelWidth = $state(loadWidth("entry"));
let dragging = $state(false);
let addOpen = $state(false);
// The entry that a new one goes after.
let addAfter = $state.raw<DbEntry | null>(null);
let all = $state<AllEntries>();
let rankingDialog: RankingDialog;
let query = $state("");
let filters = $state.raw(NO_FILTERS);
// The tags that filter Up next, apart from the filters of All.
let tagChoice = $state.raw(NO_FILTERS.tags);
const TAGS_KEY = "upNextFilters";
let tagsOpen = $state(isStoredOpen(TAGS_KEY));
let sort = $state<Sort | null>({ key: "title", desc: false });
let page = $state(1);
let editOpen = $state(false);
let deleteOpen = $state(false);
let deleteEntryOpen = $state(false);
let entriesToDelete = $state.raw<DbEntry[]>([]);
let loadError = $state<string | null>(null);
// The message about the entry that the user added last.
let added = $state<string | null>(null);
let addedTimer: ReturnType<typeof setTimeout> | undefined;

const selected = $derived(entries?.find((e) => e.id === selectedId) ?? null);

// Only the tags that an entry of Up next has.
const upNextTags = $derived.by(() => {
	const order = new Order(entries ?? []);
	return tagNames(
		(entries ?? []).filter((e) => !isEnded(e.status) && !order.waitsFor(e)),
	);
});
const upNextChoice = $derived(knownChoice(tagChoice, upNextTags));

// A new status or a change of the runs can move the next entry in or out of Up next, which the user did not ask for.
const news = $derived.by(() => {
	if (store.undo?.field !== "status" && store.undo?.field !== "earlier")
		return null;
	return orderNews(entries ?? [], store.undo.previous);
});

// The space for the list changes at once, so that its columns fold from the start.
// The list itself then moves to its new width at the pace of the panel.
const panelOpen = $derived(selected !== null);
const isCovered = $derived(expanded && panelOpen);
// The panel keeps its wide layout until it is small again, so that its content does not jump.
const wide = $derived(expanded || wasExpanded);
let moves: Animation[] = [];
let movedTo = false;
$effect(() => {
	// While the panel closes, it keeps its layout.
	if (!panel || !panelOpen || expanded === movedTo) return;
	movedTo = expanded;
	// A second click can come before the first movement ends.
	if (moves.length > 0) for (const move of moves) move.reverse();
	else moves = movePanel(panel, smallWidth(), expanded);
	wasExpanded = true;
	settle(panel, moves);
});

async function settle(moved: HTMLElement, current: Animation[]) {
	await Promise.allSettled(current.map((move) => move.finished));
	// Another click can turn the movement around.
	if (current !== moves || moves.some((m) => m.playState === "running")) return;
	wasExpanded = expanded;
	await tick();
	if (!expanded) {
		// The width is already right on the screen.
		finishTransitions(moved);
		for (const part of moved.querySelectorAll("[data-new-place]"))
			part.animate({ opacity: [0, 1] }, duration(150));
	}
	for (const move of moves) move.cancel();
	moves = [];
}

// The graphics thread runs `fly` ahead of the list, so the panel covers the end of the list at the start.
// A change of `right` stays in the same frame as the margin of the list.
function slideIn(node: HTMLElement) {
	const width = node.offsetWidth;
	return {
		duration: duration(200),
		easing: cubicOut,
		css: (_: number, u: number) => `right: ${-u * width}px`,
	};
}

// The same width as `--panel`.
function smallWidth() {
	const available = (panel?.offsetWidth ?? 0) - 384;
	return Math.max(PANELS.entry.min, Math.min(panelWidth, available));
}
let space: HTMLElement;
let main: HTMLElement;
let addButton: HTMLButtonElement;
let spaceBefore = 0;
$effect.pre(() => {
	panelOpen;
	panelWidth;
	spaceBefore = space?.offsetWidth ?? 0;
});
$effect(() => {
	panelOpen;
	panelWidth;
	// The end of a drag changes no width, so it must not run this again.
	if (untrack(() => dragging)) return;
	const change = space.offsetWidth - spaceBefore;
	if (!spaceBefore || !change) return;
	// A second click can come before the first movement ends.
	const current = Number.parseFloat(getComputedStyle(main).marginRight);
	main.animate(
		[{ marginRight: `${current + change}px` }, { marginRight: "0px" }],
		// The curve of the panel, which is `cubicOut`.
		{ duration: duration(200), easing: "cubic-bezier(0.33, 1, 0.67, 1)" },
	);
});

async function load() {
	try {
		await store.load(backlogId);
		loadError = null;
	} catch (e) {
		loadError = errorText(e);
	}
}

onMount(load);
// The first layout is not a change, so nothing must unfold.
onMount(() => finishTransitions(main));
onMount(() => {
	const listening = getCurrentWindow().onCloseRequested((e) =>
		store.saveBeforeClose(e),
	);
	return () => listening.then((unlisten) => unlisten());
});
onDestroy(() => {
	clearTimeout(addedTimer);
	store.close();
});

// A second click on the open entry closes it.
// Only History knows the run of a row, so in the other views a second click always closes.
function select(id: number, run?: number | null) {
	if (id === selectedId && (run === undefined || run === openRun)) {
		close();
		return;
	}
	// The panel can still be down at the earlier run that it showed.
	if (id === selectedId && run === null) panel?.scrollTo({ top: 0 });
	selectedId = id;
	openRun = run ?? null;
}

function close(focusId = selectedId) {
	selectedId = null;
	expanded = false;
	focusRow(focusId);
}

function openAdd(before: DbEntry | null = null) {
	addAfter = before;
	addOpen = true;
}

// The row can be in a different view or on a different page.
function focusRow(id: number | null) {
	refocus(() => titleOf(id) ?? tabStopTitle() ?? addButton);
}

async function warnInvalid(id: number, fields: string[]) {
	// The whole view can go away together with the panel.
	await tick();
	// A deleted entry has nothing to save.
	if (!entries?.some((e) => e.id === id)) return;
	const reason = `The value of the ${fields.join(" and the ")} is not valid.`;
	if (store.closed) onLost(backlogId, reason);
	else store.invalid = `Not saved: ${reason}`;
}

function askToDelete(ids: number[]) {
	entriesToDelete = (entries ?? []).filter((e) => ids.includes(e.id));
	deleteEntryOpen = true;
}

// The expanded entry covers the list.
function show(next: (typeof VIEWS)[number]) {
	view = next;
	expanded = false;
}

async function search() {
	show("All");
	await tick();
	all?.focusSearch();
}

// Many changes leave the focus in a field, which has nothing of its own to take back then.
const undoesInField = (e: KeyboardEvent) =>
	!e.defaultPrevented &&
	!isDialogOpen() &&
	!store.typedAfter &&
	keyName(e) === "Mod+z";

function onkeydown(e: KeyboardEvent) {
	const pressed = undoesInField(e) ? "Mod+z" : shortcut(e);
	if (pressed === "Mod+n" && entries) openAdd();
	else if (pressed === "Mod+f") search();
	else if (pressed === "Mod+1") show("Up next");
	else if (pressed === "Mod+2") show("History");
	else if (pressed === "Mod+3") show("Ranking");
	else if (pressed === "Mod+4") show("All");
	else if (pressed === "Mod+z" && store.undo) store.revert();
	else if (pressed === "Delete" && selected) askToDelete([selected.id]);
	else return;
	// The web view has its own actions for some of these keys.
	e.preventDefault();
}
</script>

<svelte:window {onkeydown} oninput={() => (store.typedAfter = true)} />

<!-- The list keeps 24rem. Without space for both, the panel covers its end little by
     little, because the list would jump if the panel started to cover it at once. -->
<div
	class="@container relative min-w-0 flex-1 overflow-clip"
	style:--panel="clamp(22rem, {panelWidth}px, 100% - 24rem)"
>
<div bind:this={space} class={["@container h-full", panelOpen && "mr-[min(var(--panel),max(0px,100%-24rem))]"]}>
<main
	bind:this={main}
	class="h-full overflow-x-hidden overflow-y-auto px-8 py-4"
	inert={isCovered}
>
	<!-- The tabs have their own line, because a narrow list has no space for them next to the name. -->
	<header class="mb-4 flex flex-wrap items-center justify-between gap-2">
		<div class="flex min-w-0 flex-1 items-center gap-1">
			<h1 class="truncate text-lg font-semibold">{backlog.name}</h1>
			<button
				type="button"
				class="btn btn-ghost w-8 px-0"
				aria-label="Edit backlog"
				title="Edit backlog"
				onclick={() => (editOpen = true)}
			>
				<PencilIcon />
			</button>
		</div>
		<button
			type="button"
			bind:this={addButton}
			class="btn btn-primary"
			title="Add entry ({MOD}+N)"
			disabled={!entries}
			onclick={() => openAdd()}
		>
			<PlusIcon />
			Add entry
		</button>
		<div class="flex w-full items-center gap-1 @lg:gap-2">
		<div class="inline-flex gap-0.5 rounded-md bg-selected p-0.5" role="group" aria-label="View">
			{#each VIEWS as name, i (name)}
				<button
					type="button"
					title="{name} ({MOD}+{i + 1})"
					aria-pressed={view === name}
					class="btn h-7 rounded-sm px-2 text-muted @lg:px-3 hover:text-text aria-pressed:bg-raised aria-pressed:text-text aria-pressed:shadow-xs"
					onclick={() => (view = name)}
				>
					{name}
				</button>
			{/each}
		</div>
		<!-- A user without tags has nothing to filter here. -->
		{#if view === "Up next" && upNextTags.length > 0}
			<div class="ml-auto flex gap-1 @lg:gap-2">
				<FilterButtons
					compact
					count={upNextChoice.include.length + upNextChoice.exclude.length}
					bind:open={tagsOpen}
					storageKey={TAGS_KEY}
					onClear={() => (tagChoice = NO_FILTERS.tags)}
				/>
			</div>
		{/if}
		</div>
	</header>

	{#if entries}
		{#if view === "Up next"}
			<UpNext
				{entries}
				unit={backlog.unit}
				{selectedId}
				onSelect={select}
				onStatus={(id, status) => store.save([id], { status })}
				tags={upNextTags}
				choice={upNextChoice}
				filtersOpen={tagsOpen}
				onChoose={(choice) => (tagChoice = choice)}
			/>
		{:else if view === "History"}
			<History {entries} {selectedId} {openRun} onSelect={select} />
		{:else if view === "Ranking"}
			<Ranking
				{entries}
				{selectedId}
				onSelect={select}
				onPlace={(ids) => rankingDialog.start(ids)}
				onMove={(ids) => store.saveRanking(ids)}
			/>
		{:else if entries.length === 0}
			<p class="py-16 text-center text-muted">This backlog is empty.</p>
		{:else}
			<AllEntries
				bind:this={all}
				{entries}
				unit={backlog.unit}
				{selectedId}
				covered={isCovered}
				onSelect={select}
				onChange={(ids, change) => store.save(ids, change)}
				onTags={(tags) => store.saveTags(tags)}
				onDelete={askToDelete}
				bind:query
				bind:filters
				bind:sort
				bind:page
			/>
		{/if}
	{:else if loadError}
		<div class="flex flex-col items-center gap-2 py-16 text-center">
			<h2 class="text-2xl font-semibold">The entries did not load</h2>
			<p class="max-w-xl text-balance wrap-anywhere whitespace-pre-line text-muted select-text">{loadError}</p>
			<!-- "Add entry" is the primary button of the view. -->
			<button type="button" class="btn btn-outline mt-4" onclick={load}>Try again</button>
		</div>
	{/if}
</main>
</div>

{#if selected}
	<aside
		bind:this={panel}
		aria-label={selected.title}
		class={[
			"absolute inset-y-0 right-0 z-10 overflow-y-auto",
			!dragging && [wide ? "transition-colors" : "transition-[width]", PANEL_MOTION],
			wide ? "w-full border-l border-border shadow-2xl" : "w-(--panel) @max-[46rem]:shadow-2xl",
			expanded ? "bg-surface" : "bg-app",
		]}
		transition:slideIn
		onoutroend={() => {
			moves = [];
			movedTo = false;
			wasExpanded = false;
		}}
	>
		{#key selected.id}
			<EntryPanel
				entry={selected}
				entries={entries ?? []}
				unit={backlog.unit}
				template={backlog.template}
				site={backlog.site}
				bind:expanded
				bind:openRun
				{wide}
				onSave={(id, change) => store.save([id], change)}
				onOpen={(id) => {
					selectedId = id;
					openRun = null;
					focusRow(id);
				}}
				onPlace={() => rankingDialog.start([selected.id])}
				onAddNext={() => openAdd(selected)}
				onDelete={() => askToDelete([selected.id])}
				onInvalid={warnInvalid}
				onClose={() => close()}
			/>
		{/key}
	</aside>
	{#if !wide}
		<ResizeHandle
			panel="entry"
			label="Width of the entry panel"
			side="right"
			class={["right-[calc(var(--panel)-0.25rem)]", !dragging && ["transition-[right]", PANEL_MOTION]]}
			bind:width={panelWidth}
			bind:dragging
		/>
	{/if}
{/if}
</div>

<div class="fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2" role="status">
	{#if added !== null && !store.error && !store.invalid}
		<p transition:fly={messageMotion()} class="rounded-md bg-text px-4 py-2.5 text-on-solid shadow-lg wrap-anywhere">
			{added}
		</p>
	{/if}
	{#if store.undo && !store.error && !store.invalid}
		<p {@attach returnFocus} transition:fly={messageMotion()} class="flex items-center gap-2 rounded-md bg-text py-1 pr-1 pl-4 text-on-solid shadow-lg">
			<span class="wrap-anywhere">
				{changeMessage(store.undo, entries ?? [])}{news ? `. ${news}` : ""}
			</span>
			<button type="button" class="btn hover:bg-on-solid/15" title="Undo ({MOD}+Z)" onclick={() => store.revert()}>
				<UndoIcon />
				Undo
			</button>
		</p>
	{/if}
</div>

<ErrorMessage
	bind:message={
		() => store.error?.text ?? store.invalid,
		() => {
			if (store.error) store.error = null;
			else store.invalid = null;
		}
	}
	onRetry={store.error?.canRetry
		? () => {
				store.error = null;
				store.flush();
			}
		: undefined}
/>

<EntryDialog
	bind:open={addOpen}
	{backlog}
	entries={entries ?? []}
	before={addAfter}
	status={view === "History" || view === "Ranking" ? "finished" : "pending"}
	onClosed={() => focusRow(selectedId)}
	onAdded={async (entry) => {
		store.entries = [...(entries ?? []), entry];
		const blocker = new Order(store.entries).waitsFor(entry);
		// Up next does not show an entry that waits, so the view stays.
		const inView =
			blocker || view === "All" || (view === "Ranking" && isEnded(entry.status));
		if (!inView) view = isEnded(entry.status) ? "History" : "Up next";
		await tick();
		// The search, the filters, the tags, or the page can hide it.
		const isHidden = !shownIds().includes(entry.id);
		const notes = [
			blocker && ` It waits for "${blocker.title}".`,
			isHidden && view === "All" && " This page of All does not show it.",
			isHidden &&
				view === "Up next" &&
				!blocker &&
				" The selected tags hide it.",
		].filter(Boolean);
		added = `Added "${entry.title}"${notes.length > 0 ? "." : ""}${notes.join("")}`;
		clearTimeout(addedTimer);
		addedTimer = setTimeout(() => (added = null), ADDED_MS);
	}}
/>
<RankingDialog
	bind:this={rankingDialog}
	entries={entries ?? []}
	onRank={(ids) => store.saveRanking(ids)}
	onClosed={(id) => {
		focusRow(id);
		// The new place can be out of sight.
		if (view === "Ranking") titleOf(id)?.scrollIntoView({ block: "nearest" });
	}}
/>
<ConfirmDialog
	bind:open={deleteEntryOpen}
	title={entriesToDelete.length === 1 ? "Delete entry?" : `Delete ${entriesToDelete.length} entries?`}
	confirmLabel="Delete"
	danger
	onConfirm={async () => {
		const ids = entriesToDelete.map((entry) => entry.id);
		store.error = null;
		try {
			await deleteEntries(ids);
		} catch (e) {
			store.error = { text: `Not deleted: ${errorText(e)}`, canRetry: false };
			return;
		}
		const beside = besideGone(shownIds(), ids);
		store.forget(ids);
		if (selected) focusRow(beside);
		else close(beside);
	}}
>
	{#if entriesToDelete.length === 1}
		<span class="italic">"{entriesToDelete[0].title}"</span>
	{:else}
		{entriesToDelete.length} entries
	{/if}
	will be permanently removed. <span class="font-bold">This cannot be undone.</span>
</ConfirmDialog>
<BacklogDialog
	bind:open={editOpen}
	{backlog}
	entries={entries ?? []}
	onSubmitted={onChanged}
	onTags={(changes) => store.saveTags(changeTags(entries ?? [], changes))}
	onDelete={() => {
		editOpen = false;
		deleteOpen = true;
	}}
/>
<DeleteBacklogDialog
	bind:open={deleteOpen}
	{backlog}
	entryCount={entries?.length ?? null}
	onDeleted={() => {
		store.discard();
		saveDraft("entry", backlogId, null);
		saveDraft("waiting", backlogId, null);
		saveDraft("backlog", backlogId, null);
		onDeleted();
	}}
/>
