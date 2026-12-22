<script module lang="ts">
import type { ColumnDef, RowData } from "@tanstack/table-core";
import type { Component } from "svelte";
import InterestBadge from "$lib/components/interest-badge.svelte";
import RatingBadge from "$lib/components/rating-badge.svelte";
import StatusBadge from "$lib/components/status-badge.svelte";
import { renderComponent } from "$lib/components/table/index.js";
import { INTEREST_RANK, STATUS_RANK } from "$lib/db";
import type { Entry } from "$lib/priority";

declare module "@tanstack/table-core" {
	interface ColumnMeta<TData extends RowData, TValue> {
		headAlign?: "left" | "center" | "right";
		align?: "left" | "center" | "right";
	}
}

const columns: ColumnDef<Entry>[] = [
	{ accessorKey: "title", header: "Title" },
	{
		accessorKey: "rating",
		header: "Rating",
		meta: { headAlign: "center", align: "center" },
		accessorFn: (row) => row.rating ?? undefined,
		sortUndefined: "last",
		sortingFn: "basic",
		cell: (c) =>
			renderComponent(RatingBadge as Component<Record<string, unknown>>, {
				rating: c.getValue(),
			}),
	},
	{
		accessorKey: "status",
		header: "Status",
		meta: { headAlign: "center", align: "center" },
		sortingFn: (a, b) =>
			STATUS_RANK[a.original.status] - STATUS_RANK[b.original.status],
		cell: (c) =>
			renderComponent(StatusBadge as Component<Record<string, unknown>>, {
				status: c.row.original.status,
			}),
	},
	{
		accessorKey: "score",
		header: "Score",
		meta: { headAlign: "center", align: "right" },
	},
	{
		accessorKey: "duration",
		header: "Duration",
		meta: { headAlign: "center", align: "right" },
	},
	{
		accessorKey: "interest",
		header: "Interest",
		meta: { headAlign: "center", align: "center" },
		sortingFn: (a, b) =>
			INTEREST_RANK[a.original.interest] - INTEREST_RANK[b.original.interest],
		cell: (c) =>
			renderComponent(InterestBadge as Component<Record<string, unknown>>, {
				interest: c.row.original.interest,
			}),
	},
	{
		accessorKey: "priority",
		header: "Priority",
		meta: { headAlign: "center", align: "right" },
		sortUndefined: "last",
		sortingFn: "basic",
		cell: (c) => c.getValue() ?? "-",
	},
];
</script>

<script lang="ts">
import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
import ChevronsUpDownIcon from "@lucide/svelte/icons/chevrons-up-down";
import PencilIcon from "@lucide/svelte/icons/pencil";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import {
	getCoreRowModel,
	getSortedRowModel,
	type SortingState,
} from "@tanstack/table-core";
import DeleteEntryDialog from "$lib/components/delete-entry-dialog.svelte";
import {
	createSvelteTable,
	FlexRender,
} from "$lib/components/table/index.js";
import { type DbEntry } from "$lib/db";

type DataTableProps = {
	data: Entry[];
	onDelete: (id: number) => void;
	onEditRequest: (entry: DbEntry) => void;
};

let { data, onDelete, onEditRequest }: DataTableProps = $props();

let pendingDelete = $state<DbEntry | null>(null);
let deleteOpen = $state(false);

let sorting = $state<SortingState>([{ id: "priority", desc: true }]);

const table = createSvelteTable({
	get data() {
		return data;
	},
	get columns() {
		return columns;
	},
	getCoreRowModel: getCoreRowModel(),
	getSortedRowModel: getSortedRowModel(),
	state: {
		get sorting() {
			return sorting;
		},
	},
	onSortingChange: (updater) => {
		sorting =
			typeof updater === "function"
				? (updater as (old: SortingState) => SortingState)(sorting)
				: updater;
	},
});
</script>

<div class="rounded-md border">
	<div class="relative w-full overflow-x-auto">
		<table class="w-full caption-bottom text-sm">
			<thead class="[&_tr]:border-b">
				{#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
					<tr class="border-b transition-colors hover:bg-muted/50">
						{#each headerGroup.headers as header (header.id)}
							{@const sorted = header.column.getIsSorted()}
							<th
								colspan={header.colSpan}
								aria-sort={sorted === "asc"
									? "ascending"
									: sorted === "desc"
										? "descending"
										: "none"}
								class={[
									"h-10 px-2 align-middle font-medium whitespace-nowrap text-foreground",
									header.column.columnDef.meta?.headAlign === "center"
										? "text-center"
										: "text-left",
								]}
							>
								{#if !header.isPlaceholder}
									<button
										type="button"
										onclick={header.column.getToggleSortingHandler()!}
										class="inline-flex items-center gap-1 font-bold cursor-pointer select-none hover:text-foreground/80 transition-colors"
									>
										<FlexRender
											content={header.column.columnDef.header}
											context={header.getContext()}
										/>
										{#if sorted === "asc"}
											<ArrowUpIcon class="size-3.5" />
										{:else if sorted === "desc"}
											<ArrowDownIcon class="size-3.5" />
										{:else}
											<ChevronsUpDownIcon class="size-3.5 opacity-50" />
										{/if}
									</button>
								{/if}
							</th>
						{/each}
					</tr>
				{/each}
			</thead>
			<tbody class="[&_tr:last-child]:border-0">
				{#each table.getRowModel().rows as row (row.id)}
					<tr class="group relative border-b transition-colors hover:bg-muted/50">
						{#each row.getVisibleCells() as cell (cell.id)}
							<td
								class={[
									"p-2 align-middle whitespace-nowrap",
									cell.column.columnDef.meta?.align === "right" && "text-right",
									cell.column.columnDef.meta?.align === "center" && "text-center",
								]}
							>
								<FlexRender
									content={cell.column.columnDef.cell}
									context={cell.getContext()}
								/>
							</td>
						{/each}
						<td class="relative w-0 p-0 align-middle whitespace-nowrap">
							<div
								role="group"
								class="absolute top-0 right-2 flex w-fit -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100"
							>
								<button
									type="button"
									aria-label="Edit entry"
									onclick={() => onEditRequest(row.original)}
									class="btn btn-outline size-6 rounded-r-none px-0"
								>
									<PencilIcon class="size-3" />
								</button>
								<button
									type="button"
									aria-label="Delete entry"
									onclick={() => {
										pendingDelete = row.original;
										deleteOpen = true;
									}}
									class="btn btn-outline size-6 rounded-l-none border-l-0 px-0 text-destructive hover:bg-red-100 hover:text-destructive"
								>
									<Trash2Icon class="size-3" />
								</button>
							</div>
						</td>
					</tr>
				{:else}
					<tr class="border-b transition-colors hover:bg-muted/50">
						<td colspan={columns.length + 1} class="h-24 p-2 text-center align-middle whitespace-nowrap">
							No results.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<DeleteEntryDialog
	entry={pendingDelete}
	bind:open={deleteOpen}
	onConfirm={onDelete}
	onDismiss={() => (pendingDelete = null)}
/>
