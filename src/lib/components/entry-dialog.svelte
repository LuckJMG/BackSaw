<script lang="ts">
import CheckIcon from "@lucide/svelte/icons/check";
import PlusIcon from "@lucide/svelte/icons/plus";
import DateField from "$lib/components/date-field.svelte";
import InterestLabel from "$lib/components/interest-label.svelte";
import Modal from "$lib/components/modal.svelte";
import OptionGroup from "$lib/components/option-group.svelte";
import RatingBar from "$lib/components/rating-bar.svelte";
import StatusLabel from "$lib/components/status-label.svelte";
import { today } from "$lib/dates";
import {
	addEntry,
	type Backlog,
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInterest,
	type EntryRating,
	type EntryStatus,
	isEnded,
} from "$lib/db";

type Props = {
	backlog: Backlog;
	open: boolean;
	onAdded: (entry: DbEntry) => void;
};

let { backlog, open = $bindable(false), onAdded }: Props = $props();

const EMPTY = {
	title: "",
	status: "pending" as EntryStatus,
	interest: "neutral" as EntryInterest,
	score: null as number | null,
	duration: null as number | null,
	rating: null as EntryRating | null,
	comments: "",
	ended: null as string | null,
};

const id = $props.id();
let form = $state({ ...EMPTY });
let bulk = $state(false);
let error = $state<string | null>(null);
let submitting = $state(false);
let titleInput: HTMLInputElement;

$effect(() => {
	if (!open) return;
	form = { ...EMPTY };
	error = null;
});

async function submit() {
	if (form.score === null || form.duration === null) return;
	submitting = true;
	error = null;
	try {
		const entry = await addEntry(backlog.id, {
			...form,
			title: form.title.trim(),
			score: form.score,
			duration: form.duration,
			comments: form.comments.trim() || null,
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
			form.comments = "";
			form.ended = null;
			titleInput.focus();
		} else open = false;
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
					min="0.01"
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
		{#if bulk}
			<div>
				<p class="font-medium" aria-hidden="true">Rating</p>
				<RatingBar value={form.rating} onChange={(rating) => (form.rating = rating)} />
			</div>
			<label class="flex flex-col gap-2 font-medium">
				Comments
				<textarea class="field h-24 py-2 font-normal" bind:value={form.comments}></textarea>
			</label>
		{/if}
		{#if error}
			<p role="alert" class="text-danger">{error}</p>
		{/if}
		<div class="flex items-center justify-between gap-2">
			<label class="flex items-center gap-2">
				<span class="relative flex">
					<input
						type="checkbox"
						class="peer size-4 cursor-pointer appearance-none rounded-sm border border-muted checked:border-text checked:bg-text"
						bind:checked={bulk}
					/>
					<CheckIcon
						class="pointer-events-none absolute inset-0.5 hidden size-3 text-on-solid peer-checked:block"
						strokeWidth={3}
					/>
				</span>
				Add several
			</label>
			<button type="submit" class="btn btn-primary" disabled={submitting}>
				<PlusIcon />
				{bulk ? "Add and continue" : "Add entry"}
			</button>
		</div>
	</form>
</Modal>
