<script lang="ts">
import BadgeRadioGroup from "$lib/components/badge-radio-group.svelte";
import InterestBadge from "$lib/components/interest-badge.svelte";
import Modal from "$lib/components/modal.svelte";
import RatingBadge from "$lib/components/rating-badge.svelte";
import StatusBadge from "$lib/components/status-badge.svelte";
import {
	addEntry,
	type Backlog,
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInterest,
	type EntryRating,
	type EntryStatus,
	RATING_VALUES,
	updateEntry,
} from "$lib/db";

type Mode = "add" | "edit";

type Props = {
	mode: Mode;
	backlog: Backlog;
	open?: boolean;
	entry?: DbEntry | null;
	onSubmitted?: (entry: DbEntry) => void;
	onClose?: () => void;
};

let {
	mode,
	backlog,
	open = $bindable(false),
	entry = null,
	onSubmitted,
	onClose,
}: Props = $props();

type Form = {
	title: string;
	rating: string;
	status: EntryStatus;
	interest: EntryInterest;
	score: string;
	duration: string;
	comments: string;
};

const DEFAULT_FORM: Form = {
	title: "",
	rating: "",
	status: "pending",
	interest: "neutral",
	score: "",
	duration: "",
	comments: "",
};

const RATING_OPTIONS: readonly string[] = ["", ...RATING_VALUES.map(String)];

let form = $state<Form>({ ...DEFAULT_FORM });
let submitting = $state(false);
let bulk = $state(false);

const isEdit = $derived(mode === "edit");
const id = $props.id();

$effect(() => {
	if (isEdit && entry) {
		form.title = entry.title;
		form.rating = entry.rating == null ? "" : String(entry.rating);
		form.status = entry.status;
		form.interest = entry.interest;
		form.score = String(entry.score);
		form.duration = String(entry.duration);
		form.comments = entry.comments ?? "";
	} else {
		form = { ...DEFAULT_FORM };
	}
});

const canSubmit = $derived.by(() => {
	const score = Number(form.score);
	const duration = Number(form.duration);
	return (
		form.title.trim() !== "" &&
		Number.isFinite(score) &&
		score > 0 &&
		Number.isFinite(duration) &&
		duration > 0
	);
});

async function submit() {
	if (!canSubmit) return;
	const editing = mode === "edit" ? entry : null;
	if (mode === "edit" && !editing) return;
	submitting = true;
	try {
		const rating: EntryRating | null =
			form.rating === "" ? null : (Number(form.rating) as EntryRating);
		const comments = form.comments.trim() === "" ? null : form.comments.trim();
		const payload = {
			title: form.title.trim(),
			rating,
			status: form.status,
			score: Number(form.score),
			duration: Number(form.duration),
			interest: form.interest,
			comments,
		};
		const result = editing
			? await updateEntry(editing.id, payload)
			: await addEntry(backlog.id, payload);
		onSubmitted?.(result);
		if (!editing && bulk) {
			form.title = "";
			form.rating = "";
			form.comments = "";
		} else {
			form = { ...DEFAULT_FORM };
			open = false;
		}
	} finally {
		submitting = false;
	}
}
</script>

<Modal
	bind:open
	aria-labelledby={id}
	onDismiss={() => {
		if (isEdit) onClose?.();
	}}
>
	<h2 {id} class="leading-none font-medium">{isEdit ? "Edit Entry" : "New Entry"}</h2>
	<form
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
		class="flex flex-col gap-4"
	>
		<div class="flex flex-col gap-2">
			<label for="entry-title" class="text-sm leading-none font-medium select-none">Title</label>
			<input id="entry-title" class="field h-9" bind:value={form.title} autocomplete="off" />
		</div>
		<BadgeRadioGroup
			name="entry-status"
			label="Status"
			bind:value={form.status}
			options={ENTRY_STATUSES}
		>
			{#snippet render(status: EntryStatus)}
				<StatusBadge {status} />
			{/snippet}
		</BadgeRadioGroup>
		<BadgeRadioGroup
			name="entry-interest"
			label="Interest"
			bind:value={form.interest}
			options={ENTRY_INTERESTS}
		>
			{#snippet render(interest: EntryInterest)}
				<InterestBadge {interest} />
			{/snippet}
		</BadgeRadioGroup>
		<div class="grid grid-cols-2 gap-4">
			<div class="flex flex-col gap-2">
				<label for="entry-score" class="text-sm leading-none font-medium select-none">Score</label>
				<input
					id="entry-score"
					class="field h-9"
					type="number"
					step="0.1"
					min="0"
					bind:value={form.score}
				/>
			</div>
			<div class="flex flex-col gap-2">
				<label for="entry-duration" class="text-sm leading-none font-medium select-none">
					Duration{backlog.unit ? ` (${backlog.unit})` : ""}
				</label>
				<input
					id="entry-duration"
					class="field h-9"
					type="number"
					min="0"
					bind:value={form.duration}
				/>
			</div>
		</div>
		{#if isEdit || bulk}
			<BadgeRadioGroup
				name="entry-rating"
				label="Rating"
				bind:value={form.rating}
				options={RATING_OPTIONS}
			>
				{#snippet render(rating: string)}
					{#if rating === ""}
						<span class="badge border-transparent text-muted-foreground">-</span>
					{:else}
						<RatingBadge rating={Number(rating) as EntryRating} />
					{/if}
				{/snippet}
			</BadgeRadioGroup>
			<div class="flex flex-col gap-2">
				<label for="entry-comments" class="text-sm leading-none font-medium select-none">Comments</label>
				<textarea
					id="entry-comments"
					class="field field-sizing-content min-h-24 py-2"
					bind:value={form.comments}
					rows="4"
				></textarea>
			</div>
		{/if}
		<div
			class={isEdit
				? "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
				: "flex justify-between gap-2"}
		>
			{#if !isEdit}
				<label class="flex items-center gap-2 text-sm leading-none font-medium select-none">
					Bulk
					<input
						type="checkbox"
						role="switch"
						bind:checked={bulk}
						class="h-3.5 w-6 appearance-none rounded-full border border-transparent bg-input bg-[radial-gradient(closest-side,var(--background)_95%,transparent)] bg-size-[0.75rem_0.75rem] bg-left bg-no-repeat shadow-xs transition-all outline-none checked:bg-primary checked:bg-right focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 forced-colors:appearance-auto"
					/>
				</label>
			{/if}
			<button type="submit" class="btn btn-primary" disabled={!canSubmit || submitting}>
				{submitting
					? isEdit
						? "Saving..."
						: "Adding..."
					: isEdit
						? "Save"
						: bulk
							? "Add & next"
							: "Add"}
			</button>
		</div>
	</form>
</Modal>
