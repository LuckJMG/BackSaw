<script lang="ts">
import ArrowLeftIcon from "@lucide/svelte/icons/arrow-left";
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import MaximizeIcon from "@lucide/svelte/icons/maximize-2";
import MinimizeIcon from "@lucide/svelte/icons/minimize-2";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import XIcon from "@lucide/svelte/icons/x";
import { onDestroy, untrack } from "svelte";
import DateField from "$lib/components/date-field.svelte";
import InterestLabel from "$lib/components/interest-label.svelte";
import OptionGroup from "$lib/components/option-group.svelte";
import RatingBar from "$lib/components/rating-bar.svelte";
import StatusIcon from "$lib/components/status-icon.svelte";
import {
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInput,
	type EntryStatus,
	isEnded,
} from "$lib/db";

type Props = {
	entry: DbEntry;
	unit: string | null;
	// The name of the view that the user goes back to.
	viewName: string;
	expanded: boolean;
	onSave: (id: number, change: Partial<EntryInput>) => void;
	onDelete: () => void;
	onClose: () => void;
};

let {
	entry,
	unit,
	viewName,
	expanded = $bindable(false),
	onSave,
	onDelete,
	onClose,
}: Props = $props();

// When the panel closes, the props can already hold the next entry.
const id = untrack(() => entry.id);
const save = (change: Partial<EntryInput>) => onSave(id, change);

// Saves a field when the user leaves it. An invalid value shows the reason and stays unsaved.
function saveField(
	e: { currentTarget: HTMLInputElement },
	change: (input: HTMLInputElement) => Partial<EntryInput>,
) {
	if (e.currentTarget.reportValidity()) save(change(e.currentTarget));
}

// A pause also saves the review, so that a closed window does not lose the text.
let typing: ReturnType<typeof setTimeout> | undefined;
let unsaved: string | null = null;
function saveReview() {
	clearTimeout(typing);
	if (unsaved === null) return;
	const text = unsaved;
	unsaved = null;
	save({ comments: text.trim() ? text : null });
}
onDestroy(saveReview);

function onkeydown(e: KeyboardEvent) {
	if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
	// A blur saves the field that the user edits.
	(document.activeElement as HTMLElement | null)?.blur();
	if (expanded) expanded = false;
	else onClose();
}
</script>

<svelte:window {onkeydown} />

<aside
	aria-label={entry.title}
	class={[
		"overflow-y-auto px-6 py-4 font-serif",
		expanded
			? "min-w-0 flex-1 bg-surface"
			: "w-88 shrink-0 bg-app max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-10 max-lg:shadow-2xl",
	]}
>
	<div class="mb-4 flex items-center gap-1">
		{#if expanded}
			<button type="button" class="btn btn-ghost -ml-3" onclick={onClose}>
				<ArrowLeftIcon />
				{viewName}
			</button>
		{/if}
		<button
			type="button"
			class={["btn btn-ghost", expanded ? "ml-auto" : "mr-auto -ml-3"]}
			onclick={() => (expanded = !expanded)}
		>
			{#if expanded}
				<MinimizeIcon />
				Collapse
			{:else}
				<MaximizeIcon />
				Expand
			{/if}
		</button>
		<button
			type="button"
			class="btn btn-ghost w-8 px-0"
			aria-label="Delete entry"
			title="Delete entry"
			onclick={onDelete}
		>
			<Trash2Icon />
		</button>
		{#if !expanded}
			<button
				type="button"
				class="btn btn-ghost -mr-2 w-8 px-0"
				aria-label="Close"
				title="Close"
				onclick={onClose}
			>
				<XIcon />
			</button>
		{/if}
	</div>

	<div class={["flex flex-col gap-4", expanded && "mx-auto max-w-2xl"]}>
		<input
			class="-mx-2 rounded-md border border-transparent bg-transparent px-2 py-1 text-2xl font-semibold hover:border-border focus:bg-surface"
			aria-label="Title"
			value={entry.title}
			required
			pattern=".*\S.*"
			autocomplete="off"
			onchange={(e) => saveField(e, (input) => ({ title: input.value.trim() }))}
		/>
		{#if entry.status !== "pending"}
			<RatingBar value={entry.rating} onChange={(rating) => save({ rating })} />
		{/if}
		<div class={["grid gap-4", expanded ? "grid-cols-3" : "grid-cols-2"]}>
			<label class={["flex flex-col gap-2 font-medium", !expanded && "col-span-2"]}>
				Status
				<span class="relative">
					<span class="pointer-events-none absolute inset-y-0 left-2.5 flex items-center">
						<StatusIcon status={entry.status} />
					</span>
					<select
						class="field appearance-none px-8 font-normal capitalize"
						value={entry.status}
						onchange={(e) => save({ status: e.currentTarget.value as EntryStatus })}
					>
						{#each ENTRY_STATUSES as status (status)}
							<option value={status}>{status}</option>
						{/each}
					</select>
					<ChevronDownIcon class="pointer-events-none absolute top-2 right-2.5 size-4 text-muted" />
				</span>
			</label>
			<label class="flex flex-col gap-2 font-medium">
				Score
				<input
					class="field font-normal"
					type="number"
					step="any"
					min="0.01"
					required
					value={entry.score}
					onchange={(e) => saveField(e, (input) => ({ score: input.valueAsNumber }))}
				/>
			</label>
			<label class="flex flex-col gap-2 font-medium">
				Duration{unit ? ` (${unit})` : ""}
				<input
					class="field font-normal"
					type="number"
					min="1"
					required
					value={entry.duration}
					onchange={(e) => saveField(e, (input) => ({ duration: input.valueAsNumber }))}
				/>
			</label>
			<DateField label="Added" value={entry.added} onChange={(added) => save({ added })} />
			{#if entry.status !== "pending"}
				<DateField label="Started" value={entry.started} onChange={(started) => save({ started })} />
			{/if}
			{#if isEnded(entry.status)}
				<DateField label="Ended" value={entry.ended} onChange={(ended) => save({ ended })} />
			{/if}
			<p class="col-span-full -mt-2 text-xs text-muted">
				The month and the day are optional.
			</p>
		</div>
		{#if !isEnded(entry.status)}
			<OptionGroup
				label="Interest"
				value={entry.interest}
				options={ENTRY_INTERESTS}
				onChange={(interest) => save({ interest })}
			>
				{#snippet render(interest)}
					<InterestLabel {interest} />
				{/snippet}
			</OptionGroup>
		{/if}
		<label class="flex flex-col gap-2 font-medium">
			Comments
			<textarea
				class={["field py-2 font-normal", expanded ? "h-96 p-4 text-base/relaxed" : "h-48"]}
				value={entry.comments ?? ""}
				oninput={(e) => {
					unsaved = e.currentTarget.value;
					clearTimeout(typing);
					typing = setTimeout(saveReview, 800);
				}}
				onchange={saveReview}
			></textarea>
		</label>
	</div>
</aside>
