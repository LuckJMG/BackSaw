<script lang="ts">
import MaximizeIcon from "@lucide/svelte/icons/maximize-2";
import MinimizeIcon from "@lucide/svelte/icons/minimize-2";
import PlayIcon from "@lucide/svelte/icons/play";
import PlusIcon from "@lucide/svelte/icons/plus";
import RepeatIcon from "@lucide/svelte/icons/repeat";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import XIcon from "@lucide/svelte/icons/x";
import { onDestroy, onMount, untrack } from "svelte";
import { autosave } from "#lib/autosave.ts";
import DateField from "#lib/components/date-field.svelte";
import EarlierRuns from "#lib/components/earlier-runs.svelte";
import EntryPicker from "#lib/components/entry-picker.svelte";
import FoldSection from "#lib/components/fold-section.svelte";
import HaveItField from "#lib/components/have-it-field.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import RatingBar from "#lib/components/rating-bar.svelte";
import RecommenderField from "#lib/components/recommender-field.svelte";
import ReleaseFields from "#lib/components/release-fields.svelte";
import ReviewEditor from "#lib/components/review-editor.svelte";
import Select from "#lib/components/select.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import TagField from "#lib/components/tag-field.svelte";
import TitleSearch from "#lib/components/title-search.svelte";
import { today } from "#lib/dates.ts";
import {
	type DbEntry,
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInput,
	isEnded,
	RATING_VALUES,
	STATUS_LABELS,
} from "#lib/db.ts";
import { refocus } from "#lib/focus.ts";
import { openLink } from "#lib/links.ts";
import { now } from "#lib/now.svelte.ts";
import { Order } from "#lib/order.ts";
import { splitByRank } from "#lib/ranking.ts";
import { parseRecommender } from "#lib/recommender.ts";
import {
	canRepeat,
	nextRelease,
	REPEAT_LABELS,
	sayRelease,
} from "#lib/release.ts";
import {
	cancelRun,
	endedRuns,
	hasRating,
	hasStarted,
	startAgain,
} from "#lib/runs.ts";
import { checkPositive } from "#lib/score.ts";
import { isComposing, isDialogOpen, shortcut } from "#lib/shortcuts.ts";
import { tagNames } from "#lib/tags.ts";
import { reviewToStore } from "#lib/text.ts";
import { checkTitle } from "#lib/title.ts";

type Props = {
	entry: DbEntry;
	// Every entry of the backlog.
	entries: DbEntry[];
	unit: string | null;
	// The text that the review starts with.
	template: string | null;
	// The site that searches the title.
	site: string | null;
	expanded: boolean;
	// The layout for the expanded panel. It stays until the panel finishes the collapse.
	wide: boolean;
	onSave: (id: number, change: Partial<EntryInput>) => void;
	// Runs if the panel goes away while a field has a value that is not valid.
	onInvalid: (id: number, fields: string[]) => void;
	onOpen: (id: number) => void;
	onPlace: () => void;
	onAddNext: () => void;
	onDelete: () => void;
	onClose: () => void;
};

let {
	entry,
	entries,
	unit,
	template,
	site,
	expanded = $bindable(false),
	wide,
	onSave,
	onInvalid,
	onOpen,
	onPlace,
	onAddNext,
	onDelete,
	onClose,
}: Props = $props();

// When the panel closes, the props can already hold the next entry.
const id = untrack(() => entry.id);
const save = (change: Partial<EntryInput>) => onSave(id, change);

const showsRating = $derived(hasRating(entry));

// The editor must not go away while the user clears the text.
let typed = $state(false);
// A pending entry has nothing to review yet, but a written review stays in sight.
const showsReview = $derived(
	entry.status !== "pending" || typed || !!entry.review?.trim(),
);

const order = $derived(new Order(entries));
const waitsFor = $derived(order.waitsFor(entry));
const release = $derived(nextRelease(entry, now.day));
const recommenders = $derived(entry.recommenders.map(parseRecommender));
const placed = $derived(splitByRank(entries).placed);
const place = $derived(placed.findIndex((e) => e.id === entry.id) + 1);
let linkError = $state<string | null>(null);

let openRun = $state<number | null>(null);
let root: HTMLElement;
let statusField: HTMLElement;
let runButtons = $state<HTMLElement>();
// An import can bring a value that is not valid here, and the user did not lose that one.
const edited = new Set<HTMLInputElement>();

onMount(() => {
	// The binding can be empty when the panel goes away.
	const panel = root;
	return () => {
		const invalid = [...edited].filter(
			(input) => panel.contains(input) && !input.validity.valid,
		);
		if (invalid.length > 0)
			onInvalid(
				id,
				invalid.map((input) => input.name),
			);
	};
});

// Saves a field when the user leaves it. An invalid value shows the reason and stays unsaved.
function saveField(
	e: { currentTarget: HTMLInputElement },
	change: (input: HTMLInputElement) => Partial<EntryInput>,
) {
	if (e.currentTarget.reportValidity()) save(change(e.currentTarget));
}

// An empty field means that the user does not know the value.
const numberOf = (input: HTMLInputElement) =>
	input.value === "" ? null : input.valueAsNumber;

const review = autosave((text) =>
	save({ review: reviewToStore(text, template) }),
);
onDestroy(review.flush);

// For a button that goes away after its own click.
const focusAction = () =>
	refocus(() => (runButtons ?? statusField).querySelector("button"));

function onkeydown(e: KeyboardEvent) {
	// Escape also cancels a text composition.
	if (isComposing(e)) return;
	const pressed = shortcut(e);
	const rating = RATING_VALUES.find((value) => String(value) === pressed);
	if (showsRating && (rating || pressed === "0"))
		save({ rating: rating ?? null });
	// The selection in All takes the first Escape.
	if (e.key !== "Escape" || e.defaultPrevented || isDialogOpen()) return;
	e.preventDefault();
	// A blur saves the field that the user edits.
	const active = document.activeElement as HTMLElement | null;
	active?.blur();
	if (expanded) {
		expanded = false;
		refocus(() => active);
	} else onClose();
}
</script>

<svelte:window {onkeydown} />

{#snippet scoreAndDuration()}
	<label class="flex flex-col gap-2 font-medium">
		Score
		<input
			class="field font-normal"
			name="score"
			type="number"
			step="any"
			{@attach checkPositive("score", () => entry.score)}
			value={entry.score}
			onchange={(e) => saveField(e, (input) => ({ score: numberOf(input) }))}
		/>
	</label>
	<label class="flex flex-col gap-2 font-medium">
		Duration{unit ? ` (${unit})` : ""}
		<input
			class="field font-normal"
			name="duration"
			type="number"
			step="any"
			{@attach checkPositive("duration", () => entry.duration)}
			value={entry.duration}
			onchange={(e) => saveField(e, (input) => ({ duration: numberOf(input) }))}
		/>
	</label>
{/snippet}

{#snippet addedDate()}
	<DateField label="Added" value={entry.added} onChange={(added) => save({ added })} />
{/snippet}

{#snippet after()}
	<div class="col-span-full">
		<EntryPicker
			label="After"
			title={entry.title}
			value={entries.find((e) => e.id === entry.after) ?? null}
			options={order.candidates(entry.id)}
			onChange={(after) => save({ after })}
		/>
	</div>
{/snippet}

{#snippet recommendation()}
	<RecommenderField
		value={entry.recommenders}
		onChange={(recommenders) => {
			linkError = null;
			save({ recommenders });
		}}
	/>
{/snippet}

{#snippet tags()}
	<TagField value={entry.tags} options={tagNames(entries)} onChange={(tags) => save({ tags })} />
{/snippet}

{#snippet next()}
	{#each order.nextOf(entry.id) as { id, title } (id)}
		<button type="button" class="btn btn-outline min-w-0 shrink px-2" title="Next: {title}" onclick={() => onOpen(id)}>
			<span class="truncate">Next: {title}</span>
		</button>
	{:else}
		<button type="button" class="btn btn-outline px-2" onclick={onAddNext}>Add next</button>
	{/each}
{/snippet}

{#snippet addEarlierRun()}
	<button
		type="button"
		class="btn btn-outline px-2"
		onclick={() => {
			// The last run is the one that "Cancel run" brings back.
			openRun = 0;
			const run = { status: "finished", started: null, ended: null, rating: null } as const;
			save({ earlier: [run, ...entry.earlier] });
		}}
	>
		<PlusIcon />
		Add earlier run
	</button>
{/snippet}

<div
	bind:this={root}
	class="flex min-h-full flex-col px-6 py-4 font-serif"
	oninput={(e) => {
		if (e.target instanceof HTMLInputElement) edited.add(e.target);
	}}
>
	<!-- The buttons keep their place when the panel expands. -->
	<div data-part="buttons" class="mb-4 -mr-2 flex justify-end gap-1">
		<button
			type="button"
			class="btn btn-ghost w-8 px-0"
			aria-label={expanded ? "Collapse" : "Expand"}
			title={expanded ? "Collapse (Esc)" : "Expand"}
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
			title={expanded ? "Close" : "Close (Esc)"}
			onclick={onClose}
		>
			<XIcon />
		</button>
	</div>

	<!-- Without a review, it is only as wide as its columns, so that they are in the center and the title ends with them. -->
	<div
		data-part="content"
		class={[
			"flex flex-1 flex-col gap-4",
			wide && ["mx-auto w-full", showsReview ? "max-w-2xl @3xl:max-w-5xl" : "max-w-76 @3xl:max-w-164"],
		]}
	>
		<div class="-mx-2">
			<TitleSearch {site} title={entry.title}>
				<input
					class="w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-2xl font-semibold text-ellipsis hover:border-border focus:bg-surface"
					aria-label="Title"
					name="title"
					title={entry.title}
					value={entry.title}
					required
					{@attach checkTitle(() => entry.title)}
					autocomplete="off"
					onchange={(e) => saveField(e, (input) => ({ title: input.value.trim() }))}
				/>
			</TitleSearch>
		</div>
		{#if waitsFor || release || recommenders.length > 0}
			<div class="-mt-3 text-muted">
				{#if waitsFor}
					<p>
						Waits for
						<button type="button" class="text-left wrap-anywhere underline hover:text-text" onclick={() => onOpen(waitsFor.id)}>{waitsFor.title}</button>
					</p>
				{/if}
				{#if release}
					<p>
						{sayRelease(release, now.day)}{canRepeat(release) && entry.repeats !== "never"
							? `, ${REPEAT_LABELS[entry.repeats].toLowerCase()}`
							: ""}
					</p>
				{/if}
				{#if recommenders.length > 0}
					<!-- One name stays in the line, and several take the lines that they need. -->
					<p class={["flex gap-x-1", recommenders.length > 1 && "flex-wrap"]}>
						<span class="shrink-0">Recommended by</span>
						{#each recommenders as { name, address }, i (i)}
							{const isLast = $derived(i === recommenders.length - 1)}
							<span class="flex max-w-full min-w-0">
								{#if isLast && i > 0}<span class="mr-1">and</span>{/if}
								{#if address}
									<button
										type="button"
										class="truncate underline hover:text-text"
										title={address}
										onclick={async () => {
											linkError = null;
											linkError = await openLink(address);
										}}
									>
										{name}
									</button>
								{:else}
									<span class="truncate" title={name}>{name}</span>
								{/if}
								{#if !isLast && recommenders.length > 2}<span>,</span>{/if}
							</span>
						{/each}
					</p>
					{#if linkError}
						<p role="alert" class="text-danger">{linkError}</p>
					{/if}
				{/if}
			</div>
		{/if}
		{#if showsRating}
			<RatingBar value={entry.rating} showKeys onChange={(rating) => save({ rating })} />
		{/if}
		<!-- With space, the review goes next to the fields. Without a review, the section goes there. The second
		     row takes the rest of the height, so that the fields stay together. -->
		<div
			class={[
				"flex flex-1 flex-col gap-4",
				wide &&
					"@3xl:grid @3xl:grid-cols-[19rem_minmax(0,1fr)] @3xl:grid-rows-[auto_1fr_auto] @3xl:gap-x-12",
			]}
		>
			<!-- Short values keep the first width of the panel, so that a button stays near its text. -->
			<div class="flex max-w-76 flex-col gap-4">
				{#if endedRuns(entry).length > 0}
					<div class="flex h-8 items-center justify-between gap-2">
						<span class="truncate">
							{place ? `#${place} of ${placed.length} in the ranking` : "Not in the ranking yet"}
						</span>
						<!-- The only entry of the ranking has nothing to compare with. -->
						{#if !place || placed.length > 1}
							<button type="button" class="btn btn-outline px-2" onclick={onPlace}>
								{place ? "Place again" : "Place"}
							</button>
						{/if}
					</div>
				{/if}
				<div class="grid grid-cols-2 gap-4">
					<div bind:this={statusField}>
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
					</div>
					<!-- The next field starts a new row. -->
					<div class="flex min-w-0 flex-col justify-end gap-2">
						{#if isEnded(entry.status)}
							{@render next()}
						{:else if entry.status === "pending"}
							<button
								type="button"
								class="btn btn-outline"
								onclick={() => {
									save({ status: "active" });
									focusAction();
								}}
							>
								<PlayIcon />
								Start
							</button>
						{/if}
					</div>
					{#if !isEnded(entry.status)}
						{@render scoreAndDuration()}
					{/if}
					{#if hasStarted(entry)}
						<DateField label="Started" value={entry.started} onChange={(started) => save({ started })} />
						<!-- An active entry has no end yet, and the disabled field keeps the row complete. -->
						<DateField
							label="Ended"
							value={entry.ended}
							disabled={!isEnded(entry.status)}
							placeholder={isEnded(entry.status) ? undefined : STATUS_LABELS.active}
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
				{#if entry.status === "pending"}
					<HaveItField {entry} onChange={save} />
				{/if}
				{#if entry.earlier.length > 0}
					<EarlierRuns
						runs={entry.earlier}
						bind:open={openRun}
						onChange={(earlier) => {
							save({ earlier });
							// Without earlier runs, the whole section goes away.
							if (earlier.length === 0) focusAction();
						}}
					/>
				{/if}
				<!-- "Start again" and "Cancel run" take the place of each other. -->
				{#if isEnded(entry.status) || entry.earlier.length > 0}
					<div bind:this={runButtons} class="grid grid-cols-2 gap-4">
						{#if isEnded(entry.status)}
							<button
								type="button"
								class="btn btn-outline px-2"
								onclick={() => {
									save(startAgain(entry, today()));
									focusAction();
								}}
							>
								<RepeatIcon />
								Start again
							</button>
							{@render addEarlierRun()}
						{:else}
							<button
								type="button"
								class="btn btn-outline px-2"
								onclick={() => {
									openRun = null;
									save(cancelRun(entry) ?? {});
									focusAction();
								}}
							>
								Cancel run
							</button>
						{/if}
					</div>
				{/if}
			</div>
			<div data-new-place={showsReview ? undefined : ""} class={["max-w-76", wide && !showsReview && "@3xl:col-start-2"]}>
				<!-- What does not help at this moment of the entry waits here. -->
				{#if isEnded(entry.status)}
					<FoldSection label="Recommendation, tags, score, and dates" storageKey="endedFields" alwaysOpen={wide && !showsReview}>
						{@render recommendation()}
						{@render tags()}
						{@render after()}
						{@render scoreAndDuration()}
						{@render addedDate()}
					</FoldSection>
				{:else}
					<FoldSection label="Recommendation, tags, order, and dates" storageKey="pendingFields" alwaysOpen={wide && !showsReview}>
						{@render recommendation()}
						{@render tags()}
						{@render after()}
						{#if entry.status === "active"}
							<!-- A date that passed stays, so that the user can start a rhythm from it. -->
							<ReleaseFields label="Next release" date={release ?? entry.released} repeats={entry.repeats} onChange={save} />
						{/if}
						{@render addedDate()}
						<div class="flex min-w-0 flex-col justify-end gap-2">
							{@render next()}
						</div>
						{@render addEarlierRun()}
					</FoldSection>
				{/if}
			</div>
			{#if showsReview}
				<div
					data-new-place
					class={[
						"flex flex-col *:flex-1",
						wide &&
							"flex-1 @3xl:col-start-2 @3xl:row-span-3 @3xl:row-start-1",
					]}
				>
					<ReviewEditor
						class={wide ? "min-h-96 flex-1 p-4 text-base/relaxed" : "min-h-48"}
						value={entry.review ?? template ?? ""}
						onInput={(text) => {
							typed = true;
							review.type(text);
						}}
						onBlur={review.flush}
					/>
				</div>
			{/if}
			<!-- It acts on the whole entry, so it goes at the bottom of the panel, away from the fields. -->
			<div class={["mt-auto pt-4", wide && "@3xl:row-start-3"]}>
				<button
					type="button"
					class="btn btn-ghost -ml-3"
					title="Delete entry (Delete)"
					onclick={onDelete}
				>
					<Trash2Icon class="text-danger" />
					Delete entry
				</button>
			</div>
		</div>
	</div>
</div>
