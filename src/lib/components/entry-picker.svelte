<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import Popover from "#lib/components/popover.svelte";
import StatusIcon from "#lib/components/status-icon.svelte";
import type { DbEntry } from "#lib/db.ts";
import { likelyFirst } from "#lib/order.ts";
import { shownStatus } from "#lib/runs.ts";
import { searchTitles } from "#lib/search.ts";
import { isComposing } from "#lib/shortcuts.ts";
import { sortEntries } from "#lib/sort.ts";

type Props = {
	label: string;
	// The title of the entry that gets the value. The titles like it go first.
	title: string;
	value: DbEntry | null;
	options: DbEntry[];
	onChange: (id: number | null) => void;
};

let { label, title, value, options, onChange }: Props = $props();

const id = $props.id();
let open = $state(false);
// Null until the user types, so that the list starts with every entry.
let query = $state<string | null>(null);
let current = $state(0);
let input: HTMLInputElement;

const found = $derived(
	open
		? likelyFirst(
				sortEntries(searchTitles(options, query ?? ""), {
					key: "title",
					desc: false,
				}),
				title,
			)
		: [],
);

function show() {
	if (open) return;
	query = null;
	open = true;
	current = Math.max(
		0,
		found.findIndex((entry) => entry.id === value?.id),
	);
}

function pick(entry: DbEntry | undefined) {
	open = false;
	query = null;
	if (entry && entry.id !== value?.id) onChange(entry.id);
}

function onkeydown(e: KeyboardEvent) {
	if (isComposing(e)) return;
	const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
	if (step && !open) show();
	else if (step)
		current = Math.max(0, Math.min(found.length - 1, current + step));
	else if (e.key === "Enter" && open) {
		if (current < 0 && value) onChange(null);
		pick(found[current]);
	} else if (e.key === "Escape" && open) {
		// Escape closes only the list, not the panel or the dialog around it.
		e.stopPropagation();
		open = false;
		query = null;
	} else return;
	e.preventDefault();
}
</script>

<div class="flex min-w-0 flex-col gap-2 font-medium">
	<label for={id}>{label}</label>
	<Popover bind:open fill class="max-h-64 overflow-y-auto p-1">
		{#snippet trigger()}
			<input
				bind:this={input}
				{id}
				class="field pr-8 font-normal text-ellipsis"
				role="combobox"
				aria-autocomplete="list"
				aria-expanded={open}
				aria-controls={open ? `${id}-list` : undefined}
				aria-activedescendant={open && found[current] ? `${id}-${found[current].id}` : undefined}
				autocomplete="off"
				placeholder="No entry before it"
				value={query ?? value?.title ?? ""}
				onclick={show}
				onfocus={() => input.select()}
				oninput={() => {
					show();
					query = input.value;
					// An empty field removes the entry, so Enter must not pick the first one of the list.
					current = query.trim() === "" ? -1 : 0;
				}}
				onblur={() => {
					// Any other text is only a search.
					if (query?.trim() === "" && value) onChange(null);
					open = false;
					query = null;
					input.value = value?.title ?? "";
				}}
				{onkeydown}
			/>
			{#if value}
				<button
					type="button"
					class="btn btn-ghost absolute top-0 right-0 w-8 px-0 -outline-offset-2"
					aria-label="Remove {value.title}"
					title="Remove"
					onclick={() => {
						onChange(null);
						input.focus();
					}}
				>
					<XIcon />
				</button>
			{/if}
		{/snippet}
		<div id="{id}-list" role="listbox" aria-label={label}>
			{#each found as entry, i (entry.id)}
				<!-- The focus stays in the field, so that the user can continue to type. -->
				<button
					type="button"
					id="{id}-{entry.id}"
					role="option"
					tabindex="-1"
					aria-selected={i === current}
					class="flex h-8 w-full items-center gap-2 rounded-sm px-2 text-left hover:bg-hover aria-selected:bg-selected"
					{@attach (node) => {
						if (i === current) node.scrollIntoView({ block: "nearest" });
					}}
					onpointerdown={(e) => e.preventDefault()}
					onmousedown={(e) => e.preventDefault()}
					onclick={() => pick(entry)}
				>
					<StatusIcon status={shownStatus(entry)} />
					<span class="truncate">{entry.title}</span>
				</button>
			{:else}
				<p class="px-2 py-1.5 text-muted">No entry matches.</p>
			{/each}
		</div>
	</Popover>
</div>
