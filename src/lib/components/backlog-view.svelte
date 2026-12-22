<script lang="ts">
import PencilIcon from "@lucide/svelte/icons/pencil";
import PlusIcon from "@lucide/svelte/icons/plus";
import UndoIcon from "@lucide/svelte/icons/undo-2";
import {
	type CloseRequestedEvent,
	getCurrentWindow,
} from "@tauri-apps/api/window";
import { onDestroy, onMount, tick, untrack } from "svelte";
import { fly } from "svelte/transition";
import AllEntries from "#lib/components/all-entries.svelte";
import BacklogDialog from "#lib/components/backlog-dialog.svelte";
import ConfirmDialog from "#lib/components/confirm-dialog.svelte";
import DeleteBacklogDialog from "#lib/components/delete-backlog-dialog.svelte";
import EntryDialog from "#lib/components/entry-dialog.svelte";
import EntryPanel from "#lib/components/entry-panel.svelte";
import ErrorMessage from "#lib/components/error-message.svelte";
import History from "#lib/components/history.svelte";
import ResizeHandle from "#lib/components/resize-handle.svelte";
import UpNext from "#lib/components/up-next.svelte";
import { datesAfter, today } from "#lib/dates.ts";
import {
	type Backlog,
	type DbEntry,
	deleteEntries,
	type EntryInput,
	isEnded,
	listEntries,
	updateEntries,
} from "#lib/db.ts";
import { NO_FILTERS } from "#lib/filters.ts";
import { refocus, returnFocus } from "#lib/focus.ts";
import { duration, finishTransitions } from "#lib/motion.ts";
import { loadWidth } from "#lib/panels.ts";
import { besideGone, titleOf } from "#lib/selection.ts";
import { MOD, shortcut } from "#lib/shortcuts.ts";
import type { Sort } from "#lib/sort.ts";
import { writeQueue } from "#lib/writes.ts";

type Props = {
	backlog: Backlog;
	onChanged: (backlog: Backlog) => void;
	onDeleted: () => void;
	// Runs if a change was not saved and this view is not there any more to show it.
	onLost: (backlogId: number, reason: string) => void;
};

let { backlog, onChanged, onDeleted, onLost }: Props = $props();

const VIEWS = ["Up next", "History", "All"] as const;
const UNDO_MS = 8000;
const ADDED_MS = 4000;
// The longest time that a closed window waits for the last save.
const CLOSE_WAIT_MS = 2000;

// After the view closes, the props can already hold the next backlog.
const backlogId = untrack(() => backlog.id);
const queue = writeQueue(updateEntries);
let destroyed = false;
let closeWarned = false;

let entries = $state.raw<DbEntry[] | null>(null);
let view = $state<(typeof VIEWS)[number]>("Up next");
let selectedId = $state<number | null>(null);
let expanded = $state(false);
let panelWidth = $state(loadWidth("entry"));
let dragging = $state(false);
let addOpen = $state(false);
let all = $state<AllEntries>();
let query = $state("");
let filters = $state.raw(NO_FILTERS);
let sort = $state<Sort | null>({ key: "title", desc: false });
let page = $state(1);
let editOpen = $state(false);
let deleteOpen = $state(false);
let deleteEntryOpen = $state(false);
let entriesToDelete = $state.raw<DbEntry[]>([]);
let loadError = $state<string | null>(null);
let error = $state<{ text: string; canRetry: boolean } | null>(null);
// Fields that lost their value. It is apart from `error`, which goes away after a save.
let invalid = $state<string | null>(null);
// The entries before the last change, and the field that changed.
let undo = $state<{ previous: DbEntry[]; field: string } | null>(null);
let undoTimer: ReturnType<typeof setTimeout> | undefined;
// The title of the entry that the user added last.
let added = $state<string | null>(null);
let addedTimer: ReturnType<typeof setTimeout> | undefined;

const selected = $derived(entries?.find((e) => e.id === selectedId) ?? null);

// The space for the list changes at once, so that its columns fold from the start.
// The list itself then moves to its new width at the pace of the panel.
const panelOpen = $derived(selected !== null);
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
		// The default curve of `fly`.
		{ duration: duration(200), easing: "cubic-bezier(0.33, 1, 0.67, 1)" },
	);
});

async function load() {
	try {
		entries = await listEntries(backlogId);
		loadError = null;
	} catch (e) {
		loadError = String(e);
	}
}

onMount(load);
// The first layout is not a change, so nothing must unfold.
onMount(() => finishTransitions(main));
onMount(() => {
	const listening = getCurrentWindow().onCloseRequested(saveBeforeClose);
	return () => listening.then((unlisten) => unlisten());
});
onDestroy(() => {
	destroyed = true;
	clearTimeout(undoTimer);
	clearTimeout(addedTimer);
	flush();
});

// A second click on the open entry closes it.
function select(id: number) {
	if (id === selectedId) close();
	else selectedId = id;
}

function close(focusId = selectedId) {
	selectedId = null;
	expanded = false;
	focusRow(focusId);
}

// The row can be in a different view or on a different page.
function focusRow(id: number | null) {
	refocus(
		() =>
			titleOf(id) ??
			main.querySelector("[data-entry][tabindex='0']") ??
			addButton,
	);
}

function write(changed: DbEntry[]) {
	const byId = new Map(changed.map((e) => [e.id, e]));
	entries = (entries ?? []).map((e) => byId.get(e.id) ?? e);
	queue.add(changed);
	flush();
}

// Sends every change that is not saved yet. Gives false if one of them failed.
async function flush(): Promise<boolean> {
	const reason = await queue.flush();
	if (reason === null) {
		error = null;
		closeWarned = false;
		return true;
	}
	if (destroyed) onLost(backlogId, reason);
	// The list keeps the change, so that the user does not lose the text.
	error = { text: `The change was not saved. ${reason}`, canRetry: true };
	undo = null;
	return false;
}

async function saveBeforeClose(e: CloseRequestedEvent) {
	// A blur saves the field that the user edits.
	(document.activeElement as HTMLElement | null)?.blur();
	const saved = await Promise.race([
		flush(),
		new Promise<boolean>((resolve) =>
			setTimeout(() => resolve(true), CLOSE_WAIT_MS),
		),
	]);
	// The first time, the user sees the error. The second time, the window closes.
	if (saved || closeWarned) return;
	closeWarned = true;
	e.preventDefault();
}

function save(ids: number[], change: Partial<EntryInput>) {
	// A new or a canceled run changes several fields, and the user sees them as one.
	const field =
		"earlier" in change
			? "earlier"
			: (Object.keys(change)[0] as keyof EntryInput);
	const wanted = new Set(ids);
	const previous = (entries ?? []).filter(
		(e) => wanted.has(e.id) && e[field] !== change[field],
	);
	if (previous.length === 0) return;
	invalid = null;
	// Several changes to one field in a row are one step to undo.
	const key = (list?: DbEntry[]) => list?.map((e) => e.id).join();
	const continues =
		undo?.field === field && key(undo.previous) === key(previous);
	if (!continues) undo = { previous, field };
	clearTimeout(undoTimer);
	undoTimer = setTimeout(() => (undo = null), UNDO_MS);
	write(
		previous.map((e) => {
			const dates =
				change.status && datesAfter(e, change.status, today(), ids.length > 1);
			return { ...e, ...dates, ...change };
		}),
	);
}

async function warnInvalid(id: number, fields: string[]) {
	// The whole view can go away together with the panel.
	await tick();
	// A deleted entry has nothing to save.
	if (!entries?.some((e) => e.id === id)) return;
	if (destroyed)
		onLost(
			backlogId,
			`The value of the ${fields.join(" and the ")} is not valid.`,
		);
	else
		invalid = fields
			.map(
				(name) => `The ${name} was not saved, because its value is not valid.`,
			)
			.join(" ");
}

function askToDelete(ids: number[]) {
	entriesToDelete = (entries ?? []).filter((e) => ids.includes(e.id));
	deleteEntryOpen = true;
}

function revert() {
	if (!undo) return;
	write(undo.previous);
	undo = null;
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

function onkeydown(e: KeyboardEvent) {
	const pressed = shortcut(e);
	if (pressed === "Mod+n") addOpen = entries !== null;
	else if (pressed === "Mod+f") search();
	else if (pressed === "Mod+1") show("Up next");
	else if (pressed === "Mod+2") show("History");
	else if (pressed === "Mod+3") show("All");
	else if (pressed === "Mod+z" && undo) revert();
	else if (pressed === "Delete" && selected) askToDelete([selected.id]);
	else return;
	// The web view has its own actions for some of these keys.
	e.preventDefault();
}
</script>

<svelte:window {onkeydown} />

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
	inert={expanded && selected !== null}
>
	<!-- A narrow list keeps the space for the name. -->
	<header class="mb-4 flex items-center gap-2 @lg:gap-4">
		<div class="flex min-w-0 items-center gap-1">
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
		<div class="flex shrink-0 gap-0.5 rounded-md bg-selected p-0.5" role="group" aria-label="View">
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
		<button
			type="button"
			bind:this={addButton}
			class="btn btn-primary ml-auto px-2 @lg:px-3"
			aria-label="Add entry"
			title="Add entry ({MOD}+N)"
			disabled={!entries}
			onclick={() => (addOpen = true)}
		>
			<PlusIcon />
			<!-- The negative margin takes away the gap while the text is folded. -->
			<span class="fold -ml-1.5 @lg:unfold @lg:ml-0 @lg:px-0"><span>Add entry</span></span>
		</button>
	</header>

	{#if entries}
		{#if view === "Up next"}
			<UpNext
				{entries}
				unit={backlog.unit}
				{selectedId}
				onSelect={select}
				onStatus={(id, status) => save([id], { status })}
			/>
		{:else if view === "History"}
			<History {entries} {selectedId} onSelect={select} />
		{:else if entries.length === 0}
			<p class="py-16 text-center text-muted">This backlog is empty.</p>
		{:else}
			<AllEntries
				bind:this={all}
				{entries}
				unit={backlog.unit}
				{selectedId}
				onSelect={select}
				onChange={save}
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
		aria-label={selected.title}
		class={[
			"absolute inset-y-0 right-0 z-10 overflow-y-auto",
			// The time and the curve of the list, so that both edges move together.
			!dragging &&
				"transition-[width,background-color] duration-[calc(200ms*var(--motion))] ease-[cubic-bezier(0.33,1,0.67,1)]",
			expanded ? "w-full border-l border-border bg-surface shadow-2xl" : "w-(--panel) bg-app @max-[46rem]:shadow-2xl",
		]}
		transition:fly={{ x: "100%", opacity: 1, duration: duration(200) }}
	>
		{#key selected.id}
			<EntryPanel
				entry={selected}
				unit={backlog.unit}
				template={backlog.template}
				bind:expanded
				onSave={(id, change) => save([id], change)}
				onDelete={() => askToDelete([selected.id])}
				onInvalid={warnInvalid}
				onClose={() => close()}
			/>
		{/key}
	</aside>
	{#if !expanded}
		<ResizeHandle
			panel="entry"
			label="Width of the entry panel"
			side="right"
			class="right-[calc(var(--panel)-0.25rem)]"
			bind:width={panelWidth}
			bind:dragging
		/>
	{/if}
{/if}
</div>

<div class="fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2" role="status">
	{#if added !== null && !error && !invalid}
		<p transition:fly={{ y: 80, opacity: 1, duration: duration(150) }} class="rounded-md bg-text px-4 py-2.5 text-on-solid shadow-lg wrap-anywhere">
			Added "{added}"
		</p>
	{/if}
	{#if undo && !error && !invalid}
		<p {@attach returnFocus} transition:fly={{ y: 80, opacity: 1, duration: duration(150) }} class="flex items-center gap-2 rounded-md bg-text py-1 pr-1 pl-4 text-on-solid shadow-lg">
			<span class="first-letter:uppercase">
				{undo.field === "earlier" ? "runs" : undo.field}
				saved{undo.previous.length > 1 ? ` for ${undo.previous.length} entries` : ""}
			</span>
			<button type="button" class="btn hover:bg-on-solid/15" title="Undo ({MOD}+Z)" onclick={revert}>
				<UndoIcon />
				Undo
			</button>
		</p>
	{/if}
</div>

<ErrorMessage
	bind:message={
		() => error?.text ?? invalid,
		() => {
			if (error) error = null;
			else invalid = null;
		}
	}
	onRetry={error?.canRetry
		? () => {
				error = null;
				flush();
			}
		: undefined}
/>

<EntryDialog
	bind:open={addOpen}
	{backlog}
	onAdded={(entry) => {
		entries = [...(entries ?? []), entry];
		if (view !== "All") view = isEnded(entry.status) ? "History" : "Up next";
		added = entry.title;
		clearTimeout(addedTimer);
		addedTimer = setTimeout(() => (added = null), ADDED_MS);
	}}
/>
<ConfirmDialog
	bind:open={deleteEntryOpen}
	title={entriesToDelete.length === 1 ? "Delete entry?" : `Delete ${entriesToDelete.length} entries?`}
	confirmLabel="Delete"
	onConfirm={async () => {
		const ids = entriesToDelete.map((entry) => entry.id);
		error = null;
		try {
			await deleteEntries(ids);
		} catch (e) {
			error = { text: `Nothing was deleted. ${e}`, canRetry: false };
			return;
		}
		const rows = [...main.querySelectorAll<HTMLElement>("[data-entry]")];
		const beside = besideGone(
			rows.map((row) => Number(row.dataset.entry)),
			ids,
		);
		entries = (entries ?? []).filter((e) => !ids.includes(e.id));
		undo = null;
		queue.forget(ids);
		flush();
		if (selected) focusRow(beside);
		else close(beside);
	}}
>
	{#if entriesToDelete.length === 1}
		<span class="italic">"{entriesToDelete[0].title}"</span>
	{:else}
		{entriesToDelete.length} entries
	{/if}
	will permanently be removed. <span class="font-bold">This cannot be undone.</span>
</ConfirmDialog>
<BacklogDialog
	bind:open={editOpen}
	{backlog}
	onSubmitted={onChanged}
	onDelete={() => {
		editOpen = false;
		deleteOpen = true;
	}}
/>
<DeleteBacklogDialog
	bind:open={deleteOpen}
	{backlog}
	entryCount={entries?.length ?? null}
	{onDeleted}
/>
