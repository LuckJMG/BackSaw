<script module lang="ts">
import type {
	EntryInterest,
	EntryRating,
	EntryRepeats,
	EntryStatus,
} from "#lib/db.ts";
import { errorText } from "#lib/errors.ts";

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
	after: null as number | null,
	released: null as string | null,
	repeats: "never" as EntryRepeats,
	missing: false,
	recommenders: [] as string[],
	tags: [] as string[],
};
</script>

<script lang="ts">
import { untrack } from "svelte";
import Checkbox from "#lib/components/checkbox.svelte";
import DateField from "#lib/components/date-field.svelte";
import EntryPicker from "#lib/components/entry-picker.svelte";
import FoldSection, {
	isStoredOpen,
} from "#lib/components/fold-section.svelte";
import HaveItField from "#lib/components/have-it-field.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import RatingBar from "#lib/components/rating-bar.svelte";
import RecommenderField from "#lib/components/recommender-field.svelte";
import ReleaseFields from "#lib/components/release-fields.svelte";
import ReviewEditor from "#lib/components/review-editor.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import TagField from "#lib/components/tag-field.svelte";
import TitleSearch from "#lib/components/title-search.svelte";
import { afterStatus } from "#lib/changes.ts";
import { today } from "#lib/dates.ts";
import {
	addEntry,
	type Backlog,
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	isEnded,
} from "#lib/db.ts";
import { loadDraft, saveDraft } from "#lib/drafts.ts";
import { nextTitle } from "#lib/order.ts";
import { checkPositive } from "#lib/score.ts";
import { tagNames } from "#lib/tags.ts";
import { reviewToStore } from "#lib/text.ts";
import { checkTitle } from "#lib/title.ts";

type Props = {
	backlog: Backlog;
	open: boolean;
	entries: DbEntry[];
	// The dialog opens for the entry that goes after this one.
	before: DbEntry | null;
	// The first status of a new entry, which the user can change.
	status: EntryStatus;
	onAdded: (entry: DbEntry) => void;
	onClosed: () => void;
};

let {
	backlog,
	open = $bindable(false),
	entries,
	before,
	status,
	onAdded,
	onClosed,
}: Props = $props();

const id = $props.id();
// After the dialog goes away, the props can already hold the next backlog.
const backlogId = untrack(() => backlog.id);
let form = $state({ ...EMPTY, ...load("entry") });
// The form without changes of the user. A form that differs from it is a draft.
let start = $state.raw({ ...EMPTY });
// A draft that waits while the user adds the next entry of a different one.
let waitingDraft = $state.raw(load("waiting"));
const ORDER_KEY = "orderFields";
let orderOpen = $state(isStoredOpen(ORDER_KEY));
let hasOldDraft = $state(false);
let bulk = $state(false);
// The title of the last entry, while the dialog stays open and covers the message of the view.
let lastAdded = $state<string | null>(null);
let error = $state<string | null>(null);
let submitting = $state(false);
let titleInput: HTMLInputElement;

// A draft of version 1.1.0 or before has one recommender in a text.
function load(kind: "entry" | "waiting") {
	type Draft = typeof EMPTY & { recommender: string };
	const draft = loadDraft<Draft>(kind, backlogId);
	if (!draft) return null;
	const { recommender, ...rest } = draft;
	return recommender?.trim() ? { ...rest, recommenders: [recommender] } : rest;
}

const isDraft = () => JSON.stringify(form) !== JSON.stringify(start);

function reset() {
	start = { ...EMPTY, status };
	form = waitingDraft ? { ...EMPTY, ...waitingDraft } : { ...start };
	hasOldDraft = waitingDraft !== null;
	waitingDraft = null;
	orderOpen = form.after !== null || isStoredOpen(ORDER_KEY);
}

function startNext(entry: DbEntry) {
	const { score, duration, interest, tags } = entry;
	if (isDraft()) {
		// The user already began this one.
		if (form.after === entry.id) {
			hasOldDraft = true;
			return;
		}
		// The first draft wins, because a next entry is quick to begin again.
		waitingDraft ??= $state.snapshot(form);
	}
	const title = nextTitle(entry.title);
	form = { ...EMPTY, title, score, duration, interest, tags, after: entry.id };
	start = $state.snapshot(form);
	hasOldDraft = false;
	orderOpen = true;
}

// Each change saves the draft, because the window can close at any moment.
$effect(() => saveDraft("entry", backlogId, isDraft() ? form : null));
$effect(() => saveDraft("waiting", backlogId, waitingDraft));

$effect(() => {
	if (!open) return;
	error = null;
	lastAdded = null;
	untrack(() => {
		if (before) startNext(before);
		else if (isDraft()) hasOldDraft = true;
		else reset();
	});
});

async function submit() {
	submitting = true;
	error = null;
	try {
		const entry = await addEntry(backlog.id, {
			...form,
			title: form.title.trim(),
			rating: form.status === "pending" ? null : form.rating,
			review:
				form.review === null
					? null
					: reviewToStore(form.review, backlog.template),
			added: today(),
			// The entry can have ended long ago, so only the user knows the date.
			...afterStatus({ ...form, started: null }, form.status, today(), true),
			// The other entry can be gone since the user wrote the draft.
			after: entries.some((e) => e.id === form.after) ? form.after : null,
			earlier: [],
			rank: null,
		});
		onAdded(entry);
		if (bulk) {
			lastAdded = entry.title;
			form = { ...EMPTY, status: form.status };
			hasOldDraft = false;
			titleInput.focus();
		} else open = false;
		// The next opening resets the form, because the dialog is still visible now.
		start = $state.snapshot(form);
	} catch (e) {
		error = errorText(e);
	} finally {
		submitting = false;
	}
}
</script>

{#snippet numbers()}
	<label class="flex flex-col gap-2 font-medium">
		Score
		<input
			class="field font-normal"
			name="score"
			type="number"
			step="any"
			{@attach checkPositive("score", () => form.score)}
			bind:value={form.score}
		/>
	</label>
	<label class="flex flex-col gap-2 font-medium">
		Duration{backlog.unit ? ` (${backlog.unit})` : ""}
		<input
			class="field font-normal"
			name="duration"
			type="number"
			step="any"
			{@attach checkPositive("duration", () => form.duration)}
			bind:value={form.duration}
		/>
	</label>
{/snippet}

<Modal bind:open wide {onClosed} aria-labelledby="{id}-heading">
	<h2 id="{id}-heading" class="text-lg leading-none font-semibold">New entry</h2>
	<form
		class="flex flex-col gap-4"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<div class="flex flex-col gap-2">
			<label for="{id}-title" class="font-medium">Title</label>
			<TitleSearch site={backlog.site} title={form.title}>
				<input
					bind:this={titleInput}
					id="{id}-title"
					class="field"
					name="title"
					bind:value={form.title}
					required
					{@attach checkTitle(() => form.title)}
					autocomplete="off"
				/>
			</TitleSearch>
		</div>
		<OptionGroup label="Status" bind:value={form.status} options={ENTRY_STATUSES}>
			{#snippet render(status)}
				<StatusLabel {status} />
			{/snippet}
		</OptionGroup>
		{#if !isEnded(form.status)}
			<div class="grid grid-cols-2 gap-4">{@render numbers()}</div>
			<OptionGroup label="Interest" bind:value={form.interest} options={ENTRY_INTERESTS}>
				{#snippet render(interest)}
					<InterestLabel {interest} />
				{/snippet}
			</OptionGroup>
		{/if}
		{#if form.status === "pending"}
			<HaveItField entry={form} onChange={(change) => Object.assign(form, change)} />
		{:else}
			<!-- The first column has the width of the longest rating. -->
			<div class={["grid gap-4", isEnded(form.status) && "grid-cols-[19rem_minmax(0,1fr)]"]}>
				<div class="flex flex-col gap-2">
					<p class="font-medium" aria-hidden="true">Rating</p>
					<RatingBar value={form.rating} onChange={(rating) => (form.rating = rating)} />
				</div>
				{#if isEnded(form.status)}
					<DateField label="Ended" value={form.ended} onChange={(ended) => (form.ended = ended)} />
				{/if}
			</div>
		{/if}
		<!-- A review that the user wrote stays in sight, because the entry gets it. -->
		{#if form.status !== "pending" || form.review !== null}
			<ReviewEditor class="min-h-24" value={form.review ?? backlog.template ?? ""} onInput={(text) => (form.review = text)} />
		{/if}
		<FoldSection label={form.status === "active"
				? "Recommendation, tags, order, and next release"
				: isEnded(form.status)
					? "Recommendation, tags, order, and score"
					: "Recommendation, tags, and order"} storageKey={ORDER_KEY} bind:open={orderOpen}>
			<RecommenderField value={form.recommenders} onChange={(recommenders) => (form.recommenders = recommenders)} />
			<TagField value={form.tags} options={tagNames(entries)} onChange={(tags) => (form.tags = tags)} />
			<div class="col-span-full">
				<EntryPicker
					label="After"
					title={form.title}
					value={entries.find((e) => e.id === form.after) ?? null}
					options={entries}
					onChange={(after) => (form.after = after)}
				/>
			</div>
			{#if isEnded(form.status)}
				{@render numbers()}
			{/if}
			{#if form.status === "active"}
				<ReleaseFields
					label="Next release"
					date={form.released}
					repeats={form.repeats}
					onChange={(change) => Object.assign(form, change)}
				/>
			{/if}
		</FoldSection>
		{#if error}
			<p role="alert" class="text-danger">{error}</p>
		{/if}
		<!-- It is always there, because a screen reader reads only a change inside it. -->
		<p role="status" class={lastAdded !== null ? "text-muted wrap-anywhere" : "sr-only"}>
			{lastAdded !== null ? `Added "${lastAdded}"` : ""}
		</p>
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
				{bulk ? "Add and continue" : "Add entry"}
			</button>
		</div>
	</form>
</Modal>
