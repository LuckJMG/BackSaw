<script lang="ts">
import MaximizeIcon from "@lucide/svelte/icons/maximize-2";
import MinimizeIcon from "@lucide/svelte/icons/minimize-2";
import PlusIcon from "@lucide/svelte/icons/plus";
import RepeatIcon from "@lucide/svelte/icons/repeat";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import XIcon from "@lucide/svelte/icons/x";
import { onDestroy, untrack } from "svelte";
import DateField from "#lib/components/date-field.svelte";
import EarlierRuns from "#lib/components/earlier-runs.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import RatingBar from "#lib/components/rating-bar.svelte";
import ReviewEditor from "#lib/components/review-editor.svelte";
import Select from "#lib/components/select.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { today } from "#lib/dates.ts";
import {
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInput,
	isEnded,
	RATING_VALUES,
} from "#lib/db.ts";
import { cancelRun, startAgain } from "#lib/runs.ts";
import { shortcut } from "#lib/shortcuts.ts";
import { reviewToStore } from "#lib/text.ts";

type Props = {
	entry: DbEntry;
	unit: string | null;
	// The text that the review starts with.
	template: string | null;
	expanded: boolean;
	onSave: (id: number, change: Partial<EntryInput>) => void;
	onDelete: () => void;
	onClose: () => void;
};

let {
	entry,
	unit,
	template,
	expanded = $bindable(false),
	onSave,
	onDelete,
	onClose,
}: Props = $props();

// When the panel closes, the props can already hold the next entry.
const id = untrack(() => entry.id);
const save = (change: Partial<EntryInput>) => onSave(id, change);

// A pending entry has no rating and no template, unless it has an earlier run.
const wasTried = $derived(
	entry.status !== "pending" || entry.earlier.length > 0,
);

const shownTemplate = $derived(wasTried ? template : null);

let openRun = $state<number | null>(null);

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
	save({ review: reviewToStore(text, shownTemplate) });
}
onDestroy(saveReview);

function onkeydown(e: KeyboardEvent) {
	const pressed = shortcut(e);
	const rating = RATING_VALUES.find((value) => String(value) === pressed);
	if (wasTried && (rating || pressed === "0")) save({ rating: rating ?? null });
	if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
	e.preventDefault();
	// A blur saves the field that the user edits.
	(document.activeElement as HTMLElement | null)?.blur();
	if (expanded) expanded = false;
	else onClose();
}
</script>

<svelte:window {onkeydown} />

<div class="px-6 py-4 font-serif">
	<!-- The buttons keep their place when the panel expands. -->
	<div class="mb-4 -mr-2 flex justify-end gap-1">
		<button
			type="button"
			class="btn btn-ghost w-8 px-0"
			aria-label={expanded ? "Collapse" : "Expand"}
			title={expanded ? "Collapse" : "Expand"}
			onclick={() => (expanded = !expanded)}
		>
			{#if expanded}
				<MinimizeIcon />
			{:else}
				<MaximizeIcon />
			{/if}
		</button>
		<button
			type="button"
			class="btn btn-ghost w-8 px-0"
			aria-label="Close"
			title="Close"
			onclick={onClose}
		>
			<XIcon />
		</button>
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
		{#if wasTried}
			<RatingBar value={entry.rating} onChange={(rating) => save({ rating })} />
		{/if}
		<div class="grid grid-cols-2 gap-4">
			<Select
				label="Status"
				value={entry.status}
				options={ENTRY_STATUSES}
				onChange={(status) => save({ status })}
			>
				{#snippet render(status)}
					<StatusLabel {status} />
				{/snippet}
			</Select>
			<DateField label="Added" value={entry.added} onChange={(added) => save({ added })} />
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
			{#if entry.status !== "pending"}
				<DateField label="Started" value={entry.started} onChange={(started) => save({ started })} />
				<!-- An active entry has no end yet, and the disabled field keeps the row complete. -->
				<DateField
					label="Ended"
					value={entry.ended}
					disabled={!isEnded(entry.status)}
					placeholder={isEnded(entry.status) ? undefined : "In progress"}
					onChange={(ended) => save({ ended })}
				/>
			{/if}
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
		{#if entry.earlier.length > 0}
			<EarlierRuns
				runs={entry.earlier}
				bind:open={openRun}
				onChange={(earlier) => save({ earlier })}
			/>
		{/if}
		<div class="grid grid-cols-2 gap-4">
			{#if isEnded(entry.status)}
				<button
					type="button"
					class="btn btn-outline px-2"
					onclick={() => save(startAgain(entry, today()))}
				>
					<RepeatIcon />
					Start again
				</button>
			{:else if entry.earlier.length > 0}
				<button
					type="button"
					class="btn btn-outline px-2"
					onclick={() => {
						openRun = null;
						save(cancelRun(entry) ?? {});
					}}
				>
					<XIcon />
					Cancel run
				</button>
			{/if}
			<button
				type="button"
				class="btn btn-outline px-2"
				onclick={() => {
					openRun = entry.earlier.length;
					const run = { status: "finished", started: null, ended: null, rating: null } as const;
					save({ earlier: [...entry.earlier, run] });
				}}
			>
				<PlusIcon />
				Add earlier run
			</button>
		</div>
		<ReviewEditor
			class={expanded ? "min-h-96 p-4 text-base/relaxed" : "min-h-48"}
			value={entry.review ?? shownTemplate ?? ""}
			onInput={(text) => {
				unsaved = text;
				clearTimeout(typing);
				typing = setTimeout(saveReview, 800);
			}}
			onBlur={saveReview}
		/>
		<button
			type="button"
			class="btn btn-ghost -ml-3 self-start text-danger hover:text-danger"
			title="Delete entry (Delete)"
			onclick={onDelete}
		>
			<Trash2Icon />
			Delete entry
		</button>
	</div>
</div>
