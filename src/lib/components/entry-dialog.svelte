<script module lang="ts">
import type { EntryInterest, EntryRating, EntryStatus } from "#lib/db.ts";

const EMPTY = {
	title: "",
	status: "pending" as EntryStatus,
	interest: "neutral" as EntryInterest,
	score: null as number | null,
	duration: null as number | null,
	rating: null as EntryRating | null,
	// Null until the user writes.
	review: null as string | null,
	ended: null as string | null,
};

// The drafts of the backlogs that are not open. They last until the app closes.
const drafts = new Map<number, typeof EMPTY>();
</script>

<script lang="ts">
import PlusIcon from "@lucide/svelte/icons/plus";
import { onDestroy, untrack } from "svelte";
import Checkbox from "#lib/components/checkbox.svelte";
import DateField from "#lib/components/date-field.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import RatingBar from "#lib/components/rating-bar.svelte";
import ReviewEditor from "#lib/components/review-editor.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { today } from "#lib/dates.ts";
import {
	addEntry,
	type Backlog,
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	isEnded,
} from "#lib/db.ts";
import { refocus } from "#lib/focus.ts";
import { checkScore } from "#lib/score.ts";
import { reviewToStore } from "#lib/text.ts";

type Props = {
	backlog: Backlog;
	open: boolean;
	onAdded: (entry: DbEntry) => void;
};

let { backlog, open = $bindable(false), onAdded }: Props = $props();

const id = $props.id();
// After the dialog goes away, the props can already hold the next backlog.
const backlogId = untrack(() => backlog.id);
let form = $state(drafts.get(backlogId) ?? { ...EMPTY });
// The form without changes of the user. A form that differs from it is a draft.
let start = { ...EMPTY };
let hasOldDraft = $state(false);
let bulk = $state(false);
let error = $state<string | null>(null);
let submitting = $state(false);
let titleInput: HTMLInputElement;

const isDraft = () => JSON.stringify(form) !== JSON.stringify(start);

function reset() {
	form = { ...EMPTY };
	start = { ...EMPTY };
	hasOldDraft = false;
}

onDestroy(() => {
	if (isDraft()) drafts.set(backlogId, $state.snapshot(form));
	else drafts.delete(backlogId);
});

$effect(() => {
	if (!open) return;
	error = null;
	untrack(() => {
		if (isDraft()) hasOldDraft = true;
		else reset();
	});
});

async function submit() {
	if (form.score === null || form.duration === null) return;
	submitting = true;
	error = null;
	try {
		const entry = await addEntry(backlog.id, {
			...form,
			title: form.title.trim(),
			rating: form.status === "pending" ? null : form.rating,
			score: form.score,
			duration: form.duration,
			review:
				form.review === null
					? null
					: reviewToStore(form.review, backlog.template),
			added: today(),
			started: form.status === "active" ? today() : null,
			// The entry can have ended long ago, so only the user knows the date.
			ended: isEnded(form.status) ? form.ended : null,
			earlier: [],
		});
		onAdded(entry);
		if (bulk) {
			form.title = "";
			form.rating = null;
			form.review = null;
			form.ended = null;
			hasOldDraft = false;
			titleInput.focus();
		} else open = false;
		// The next opening resets the form, because the dialog is still visible now.
		start = $state.snapshot(form);
	} catch (e) {
		error = String(e);
	} finally {
		submitting = false;
	}
}
</script>

<Modal bind:open wide aria-labelledby="{id}-heading">
	<h2 id="{id}-heading" class="text-lg leading-none font-semibold">New entry</h2>
	<form
		class="flex flex-col gap-4"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<label class="flex flex-col gap-2 font-medium">
			Title
			<input
				bind:this={titleInput}
				class="field font-normal"
				name="title"
				bind:value={form.title}
				required
				pattern=".*\S.*"
				autocomplete="off"
			/>
		</label>
		<OptionGroup label="Status" bind:value={form.status} options={ENTRY_STATUSES}>
			{#snippet render(status)}
				<StatusLabel {status} />
			{/snippet}
		</OptionGroup>
		<OptionGroup label="Interest" bind:value={form.interest} options={ENTRY_INTERESTS}>
			{#snippet render(interest)}
				<InterestLabel {interest} />
			{/snippet}
		</OptionGroup>
		<div class="grid grid-cols-2 gap-4">
			<label class="flex flex-col gap-2 font-medium">
				Score
				<input
					class="field font-normal"
					name="score"
					type="number"
					step="any"
					{@attach checkScore(() => form.score)}
					required
					bind:value={form.score}
				/>
			</label>
			<label class="flex flex-col gap-2 font-medium">
				Duration{backlog.unit ? ` (${backlog.unit})` : ""}
				<input
					class="field font-normal"
					name="duration"
					type="number"
					min="1"
					required
					bind:value={form.duration}
				/>
			</label>
			{#if isEnded(form.status)}
				<DateField label="Ended" value={form.ended} onChange={(ended) => (form.ended = ended)} />
			{/if}
		</div>
		<!-- A value that the entry gets stays in sight. -->
		{#if form.status !== "pending" && (bulk || form.rating !== null)}
			<div>
				<p class="font-medium" aria-hidden="true">Rating</p>
				<RatingBar
					value={form.rating}
					onChange={(rating) => {
						form.rating = rating;
						// Without a rating, the bar can go away.
						refocus(() => titleInput);
					}}
				/>
			</div>
		{/if}
		{#if bulk || form.review !== null}
			<ReviewEditor class="min-h-24" value={form.review ?? backlog.template ?? ""} onInput={(text) => (form.review = text)} />
		{/if}
		{#if error}
			<p role="alert" class="text-danger">{error}</p>
		{/if}
		<div class="flex items-center justify-between gap-2">
			<label class="flex items-center gap-2">
				<Checkbox bind:checked={bulk} />
				Add several
			</label>
			{#if hasOldDraft}
				<button
					type="button"
					class="btn btn-ghost ml-auto"
					onclick={() => {
						reset();
						titleInput.focus();
					}}
				>
					Discard draft
				</button>
			{/if}
			<button type="submit" class="btn btn-primary" disabled={submitting}>
				<PlusIcon />
				{bulk ? "Add and continue" : "Add entry"}
			</button>
		</div>
	</form>
</Modal>
