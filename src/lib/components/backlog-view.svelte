<script lang="ts">
import PencilIcon from "@lucide/svelte/icons/pencil";
import PlusIcon from "@lucide/svelte/icons/plus";
import UndoIcon from "@lucide/svelte/icons/undo-2";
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
import { duration } from "#lib/motion.ts";
import { loadWidth } from "#lib/panels.ts";
import { MOD, shortcut } from "#lib/shortcuts.ts";

type Props = {
	backlog: Backlog;
	onChanged: (backlog: Backlog) => void;
	onDeleted: () => void;
};

let { backlog, onChanged, onDeleted }: Props = $props();

const VIEWS = ["Up next", "History", "All"] as const;
const UNDO_MS = 8000;

let entries = $state.raw<DbEntry[] | null>(null);
let view = $state<(typeof VIEWS)[number]>("Up next");
let selectedId = $state<number | null>(null);
let expanded = $state(false);
let panelWidth = $state(loadWidth("entry"));
let dragging = $state(false);
let addOpen = $state(false);
let all = $state<AllEntries>();
let editOpen = $state(false);
let deleteOpen = $state(false);
let deleteEntryOpen = $state(false);
let entriesToDelete = $state.raw<DbEntry[]>([]);
let error = $state<string | null>(null);
// The entries before the last change, and the field that changed.
let undo = $state<{ previous: DbEntry[]; field: string } | null>(null);
let undoTimer: ReturnType<typeof setTimeout> | undefined;

const selected = $derived(entries?.find((e) => e.id === selectedId) ?? null);

// The space for the list changes at once, so that its columns fold from the start.
// The list itself then moves to its new width at the pace of the panel.
const panelOpen = $derived(selected !== null);
let space: HTMLElement;
let main: HTMLElement;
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

onMount(async () => {
	try {
		entries = await listEntries(backlog.id);
	} catch (e) {
		error = `The entries did not load. ${e}`;
	}
});
onDestroy(() => clearTimeout(undoTimer));

// A second click on the open entry closes it.
function select(id: number) {
	if (id === selectedId) close();
	else selectedId = id;
}

function close() {
	selectedId = null;
	expanded = false;
}

async function write(changed: DbEntry[]) {
	error = null;
	const byId = new Map(changed.map((e) => [e.id, e]));
	entries = (entries ?? []).map((e) => byId.get(e.id) ?? e);
	try {
		await updateEntries(changed);
	} catch (e) {
		error = `The change was not saved. ${e}`;
		undo = null;
		entries = await listEntries(backlog.id);
	}
}

function save(ids: number[], change: Partial<EntryInput>) {
	const field = Object.keys(change)[0] as keyof EntryInput;
	const wanted = new Set(ids);
	const previous = (entries ?? []).filter(
		(e) => wanted.has(e.id) && e[field] !== change[field],
	);
	if (previous.length === 0) return;
	// Several changes to one field in a row are one step to undo.
	const key = (list?: DbEntry[]) => list?.map((e) => e.id).join();
	const continues =
		undo?.field === field && key(undo.previous) === key(previous);
	if (!continues) undo = { previous, field };
	clearTimeout(undoTimer);
	undoTimer = setTimeout(() => (undo = null), UNDO_MS);
	write(
		previous.map((e) => {
			const dates = change.status && datesAfter(e, change.status, today());
			// The entries of a group did not all end today, so only the user knows the date.
			if (dates && ids.length > 1) dates.ended &&= e.ended;
			return { ...e, ...dates, ...change };
		}),
	);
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
	if (pressed === "Mod+n") addOpen = true;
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
	<header class="mb-4 flex items-center gap-4">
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
					class="btn h-7 rounded-sm text-muted hover:text-text aria-pressed:bg-raised aria-pressed:text-text aria-pressed:shadow-xs"
					onclick={() => (view = name)}
				>
					{name}
				</button>
			{/each}
		</div>
		<button
			type="button"
			class="btn btn-primary ml-auto px-2 @lg:px-3"
			aria-label="Add entry"
			title="Add entry ({MOD}+N)"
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
		{:else}
			<AllEntries
				bind:this={all}
				{entries}
				unit={backlog.unit}
				{selectedId}
				onSelect={select}
				onChange={save}
				onDelete={askToDelete}
			/>
		{/if}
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
				onClose={close}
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

<div class="fixed bottom-4 left-1/2 z-20 -translate-x-1/2" role="status">
	{#if undo && !error}
		<p transition:fly={{ y: 80, opacity: 1, duration: duration(150) }} class="flex items-center gap-2 rounded-md bg-text py-1 pr-1 pl-4 text-on-solid shadow-lg">
			<span class="capitalize">{undo.field === "earlier" ? "runs" : undo.field}</span>
			saved{undo.previous.length > 1 ? ` for ${undo.previous.length} entries` : ""}
			<button type="button" class="btn hover:bg-on-solid/15" title="Undo ({MOD}+Z)" onclick={revert}>
				<UndoIcon />
				Undo
			</button>
		</p>
	{/if}
</div>

<ErrorMessage bind:message={error} />

<EntryDialog
	bind:open={addOpen}
	{backlog}
	onAdded={(entry) => {
		entries = [...(entries ?? []), entry];
		if (view !== "All") view = isEnded(entry.status) ? "History" : "Up next";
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
			error = `Nothing was deleted. ${e}`;
			return;
		}
		entries = (entries ?? []).filter((e) => !ids.includes(e.id));
		undo = null;
		if (!selected) close();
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
	entryCount={entries?.length ?? 0}
	{onDeleted}
/>
