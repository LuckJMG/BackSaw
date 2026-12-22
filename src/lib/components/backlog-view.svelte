<script lang="ts">
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import PencilIcon from "@lucide/svelte/icons/pencil";
import PlusIcon from "@lucide/svelte/icons/plus";
import SearchIcon from "@lucide/svelte/icons/search";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import XIcon from "@lucide/svelte/icons/x";
import { onMount } from "svelte";
import BacklogDialog from "$lib/components/backlog-dialog.svelte";
import DataTable from "$lib/components/data-table.svelte";
import DeleteBacklogDialog from "$lib/components/delete-backlog-dialog.svelte";
import EntryDialog from "$lib/components/entry-dialog.svelte";
import Pagination from "$lib/components/pagination.svelte";
import {
	type Backlog,
	type DbEntry,
	deleteEntry,
	ENTRY_STATUSES,
	type EntryStatus,
	listEntries,
} from "$lib/db";
import { prioritize } from "$lib/priority";

type Props = {
	backlog: Backlog;
	onChanged: (backlog: Backlog) => void;
	onDeleted: () => void;
};

let { backlog, onChanged, onDeleted }: Props = $props();

const PER_PAGE = 20;

let entries = $state.raw<DbEntry[]>([]);
let query = $state("");
let statusFilter = $state<EntryStatus | "all">("all");
let page = $state(1);
let rows = $derived(
	prioritize(entries)
		.filter((entry) =>
			entry.title.toLowerCase().includes(query.trim().toLowerCase()),
		)
		.filter((entry) => statusFilter === "all" || entry.status === statusFilter),
);
let pagedRows = $derived(rows.slice((page - 1) * PER_PAGE, page * PER_PAGE));

$effect(() => {
	rows.length;
	page = 1;
});

onMount(async () => {
	entries = await listEntries(backlog.id);
});

let dialogOpen = $state(false);
let backlogDialogOpen = $state(false);
let deleteOpen = $state(false);
let editing = $state<DbEntry | null>(null);

async function handleDelete(id: number) {
	await deleteEntry(id);
	entries = entries.filter((e) => e.id !== id);
}
</script>

<div class="mb-6 flex items-center gap-1">
	<h1 class="mr-2 min-w-0 truncate text-2xl font-semibold">{backlog.name}</h1>
	<button
		type="button"
		class="btn btn-ghost size-9 px-0 text-muted-foreground"
		aria-label="Edit backlog"
		onclick={() => (backlogDialogOpen = true)}
	>
		<PencilIcon />
	</button>
	<button
		type="button"
		class="btn btn-ghost size-9 px-0 text-muted-foreground"
		aria-label="Delete backlog"
		onclick={() => (deleteOpen = true)}
	>
		<Trash2Icon />
	</button>
</div>

<div>
	<div class="mb-4 flex items-center gap-2">
		<div class="relative max-w-sm flex-1">
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			/>
			<input
				bind:value={query}
				placeholder="Filter by title…"
				class="field h-9 pl-8"
				aria-label="Filter by title"
			/>
		</div>
		<div class="relative">
			<select
				bind:value={statusFilter}
				class="field h-9 w-30 appearance-none pr-7 text-sm dark:hover:bg-input/50"
				aria-label="Filter by status"
			>
				<option value="all">All statuses</option>
				{#each ENTRY_STATUSES as s (s)}
					<option value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
				{/each}
			</select>
			<ChevronDownIcon
				class="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground"
			/>
		</div>
		{#if statusFilter !== "all" || query !== ""}
			<button
				type="button"
				class="btn btn-ghost size-9 px-0"
				aria-label="Clear filters"
				onclick={() => {
					statusFilter = "all";
					query = "";
				}}
			>
				<XIcon />
			</button>
		{/if}
		<div class="ml-auto flex gap-2">
			<button type="button" class="btn btn-outline" onclick={() => (dialogOpen = true)}>
				<PlusIcon />
				Add entry
			</button>
		</div>
		<EntryDialog
			bind:open={dialogOpen}
			mode={editing ? "edit" : "add"}
			{backlog}
			entry={editing}
			onSubmitted={(e) => {
				entries = editing
					? entries.map((x) => (x.id === e.id ? e : x))
					: [...entries, e];
				editing = null;
			}}
			onClose={() => (editing = null)}
		/>
	</div>
	<DataTable
		unit={backlog.unit}
		data={pagedRows}
		onDelete={handleDelete}
		onEditRequest={(e) => {
			editing = { ...e };
			dialogOpen = true;
		}}
	/>
	<Pagination count={rows.length} perPage={PER_PAGE} bind:page />
</div>

<BacklogDialog bind:open={backlogDialogOpen} {backlog} onSubmitted={onChanged} />
<DeleteBacklogDialog
	bind:open={deleteOpen}
	{backlog}
	entryCount={entries.length}
	{onDeleted}
/>
