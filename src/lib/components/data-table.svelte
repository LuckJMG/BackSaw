<script lang="ts">
import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
import ChevronsUpDownIcon from "@lucide/svelte/icons/chevrons-up-down";
import PencilIcon from "@lucide/svelte/icons/pencil";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import DeleteEntryDialog from "$lib/components/delete-entry-dialog.svelte";
import InterestBadge from "$lib/components/interest-badge.svelte";
import RatingBadge from "$lib/components/rating-badge.svelte";
import StatusBadge from "$lib/components/status-badge.svelte";
import { type DbEntry } from "$lib/db";
import type { Entry } from "$lib/priority";
import { nextSort, type Sort, type SortKey, sortEntries } from "$lib/sort";

type DataTableProps = {
	unit: string | null;
	data: Entry[];
	onDelete: (id: number) => void;
	onEditRequest: (entry: DbEntry) => void;
};

let { unit, data, onDelete, onEditRequest }: DataTableProps = $props();

const columns: { key: SortKey; label: string }[] = $derived([
	{ key: "title", label: "Title" },
	{ key: "rating", label: "Rating" },
	{ key: "status", label: "Status" },
	{ key: "score", label: "Score" },
	{ key: "duration", label: unit ? `Duration (${unit})` : "Duration" },
	{ key: "interest", label: "Interest" },
	{ key: "priority", label: "Priority" },
]);

let pendingDelete = $state<DbEntry | null>(null);
let deleteOpen = $state(false);
let sort = $state<Sort | null>({ key: "priority", desc: true });
</script>

<div class="rounded-md border">
	<div class="relative w-full overflow-x-auto">
		<table class="w-full text-sm whitespace-nowrap">
			<thead>
				<tr class="border-b transition-colors hover:bg-muted/50">
					{#each columns as { key, label } (key)}
						{@const active = sort?.key === key ? sort : null}
						<th
							aria-sort={active ? (active.desc ? "descending" : "ascending") : "none"}
							class={["h-10 px-2", key === "title" ? "text-left" : "text-center"]}
						>
							<button
								type="button"
								onclick={() => (sort = nextSort(sort, key))}
								class="inline-flex items-center gap-1 font-bold cursor-pointer select-none hover:text-foreground/80 transition-colors"
							>
								{label}
								{#if !active}
									<ChevronsUpDownIcon class="size-3.5 opacity-50" />
								{:else if active.desc}
									<ArrowDownIcon class="size-3.5" />
								{:else}
									<ArrowUpIcon class="size-3.5" />
								{/if}
							</button>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody class="[&_tr:last-child]:border-0">
				{#each sortEntries(data, sort) as entry (entry.id)}
					<tr class="group relative border-b transition-colors hover:bg-muted/50">
						<td class="p-2">{entry.title}</td>
						<td class="p-2 text-center"><RatingBadge rating={entry.rating} /></td>
						<td class="p-2 text-center"><StatusBadge status={entry.status} /></td>
						<td class="p-2 text-right">{entry.score}</td>
						<td class="p-2 text-right">{entry.duration}</td>
						<td class="p-2 text-center"><InterestBadge interest={entry.interest} /></td>
						<td class="p-2 text-right">{entry.priority ?? "-"}</td>
						<td class="relative w-0 p-0 align-middle whitespace-nowrap">
							<div
								role="group"
								class="absolute top-0 right-2 flex w-fit -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100"
							>
								<button
									type="button"
									aria-label="Edit entry"
									onclick={() => onEditRequest(entry)}
									class="btn btn-outline size-6 rounded-r-none px-0"
								>
									<PencilIcon class="size-3" />
								</button>
								<button
									type="button"
									aria-label="Delete entry"
									onclick={() => {
										pendingDelete = entry;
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
					<tr>
						<td colspan={columns.length + 1} class="h-24 p-2 text-center">No results.</td>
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
