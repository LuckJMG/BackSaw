<script module lang="ts">
import type { BacklogIconName } from "#lib/components/backlog-icon.svelte";
import { SEARCH_PRESETS } from "#lib/search-site.ts";

type SiteOption = "none" | "other" | `${number}`;
const SITE_OPTIONS: SiteOption[] = [
	"none",
	...SEARCH_PRESETS.map((_, i) => `${i}` as const),
	"other",
];

type Form = {
	name: string;
	unit: string;
	icon: BacklogIconName | "";
	template: string;
	// The position of a preset, or one of the other two options.
	site: SiteOption;
	// The address of "other".
	address: string;
};
// The drafts of the backlogs that are not open. They last until the app closes.
const drafts = new Map<number | undefined, Form>();
</script>

<script lang="ts">
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import { onDestroy, untrack } from "svelte";
import BacklogIcon, {
	BACKLOG_ICONS,
} from "#lib/components/backlog-icon.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import ReviewEditor from "#lib/components/review-editor.svelte";
import Select from "#lib/components/select.svelte";
import { addBacklog, type Backlog, updateBacklog } from "#lib/db.ts";
import { errorText } from "#lib/errors.ts";
import { titleSearch } from "#lib/search-site.ts";

type Props = {
	open: boolean;
	// The backlog to edit. Without it, the dialog creates one.
	backlog?: Backlog;
	onSubmitted: (backlog: Backlog) => void;
	onDelete?: () => void;
};

let {
	open = $bindable(false),
	backlog,
	onSubmitted,
	onDelete,
}: Props = $props();

// "" is the first letter of the name.
const ICON_OPTIONS = ["", ...BACKLOG_ICONS] as const;

const id = $props.id();
// After the dialog goes away, the props can already hold the next backlog.
const backlogId = untrack(() => backlog?.id);
function siteOption(address: string | null | undefined): SiteOption {
	if (!address) return "none";
	const i = SEARCH_PRESETS.findIndex((p) => p.address === address);
	return i < 0 ? "other" : `${i}`;
}
const presetOf = (option: SiteOption) =>
	SEARCH_PRESETS.find((_, i) => `${i}` === option);
const stored = (): Form => ({
	name: backlog?.name ?? "",
	unit: backlog?.unit ?? "",
	icon: BACKLOG_ICONS.find((i) => i === backlog?.icon) ?? "",
	template: backlog?.template ?? "",
	site: siteOption(backlog?.site),
	address: siteOption(backlog?.site) === "other" ? (backlog?.site ?? "") : "",
});
let form = $state(drafts.get(backlogId) ?? stored());
// The form without changes of the user. A form that differs from it is a draft.
let start = stored();
let hasOldDraft = $state(false);
let nameInput: HTMLInputElement;
let error = $state<string | null>(null);
let submitting = $state(false);
// The unit that came from a preset. The app replaces only this one, not one that the user wrote.
let presetUnit = "";

const isDraft = () => JSON.stringify(form) !== JSON.stringify(start);

function reset() {
	form = stored();
	start = stored();
	hasOldDraft = false;
	presetUnit = "";
}

function pickSite(option: SiteOption) {
	form.site = option;
	const preset = presetOf(option);
	if (preset && ["", presetUnit].includes(form.unit.trim()))
		form.unit = presetUnit = preset.unit;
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
	submitting = true;
	error = null;
	const input = {
		name: form.name.trim(),
		unit: form.unit.trim() || null,
		icon: form.icon || null,
		template: form.template.trim() || null,
		site:
			form.site === "other"
				? form.address.trim()
				: (presetOf(form.site)?.address ?? null),
	};
	try {
		const saved = backlog
			? await updateBacklog(backlog.id, input)
			: await addBacklog(input);
		open = false;
		// The next opening resets the form, because the dialog is still visible now.
		start = $state.snapshot(form);
		onSubmitted(saved);
	} catch (e) {
		error = errorText(e);
	} finally {
		submitting = false;
	}
}
</script>

<Modal bind:open aria-labelledby="{id}-title">
	<h2 id="{id}-title" class="text-lg leading-none font-semibold">
		{backlog ? "Edit backlog" : "New backlog"}
	</h2>
	<form
		class="flex flex-col gap-4"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<div class="flex flex-col gap-2">
			<label for="{id}-name" class="text-sm leading-none font-medium select-none">Name</label>
			<input
				id="{id}-name"
				class="field"
				bind:this={nameInput}
				bind:value={form.name}
				placeholder="Games, Books, Movies…"
				autocomplete="off"
				aria-invalid={error !== null}
				aria-describedby={error ? `${id}-error` : undefined}
			/>
			{#if error}
				<p id="{id}-error" role="alert" class="text-sm text-danger">{error}</p>
			{/if}
		</div>
		<div class="flex flex-col gap-2 text-sm">
			<Select label="Search site" value={form.site} options={SITE_OPTIONS} onChange={pickSite}>
				{#snippet render(option)}
					{const preset = $derived(presetOf(option))}
					{#if preset}
						<span class="truncate">{preset.name} <span class="text-muted">{preset.media}</span></span>
					{:else}
						{option === "none" ? "None" : "Other…"}
					{/if}
				{/snippet}
			</Select>
			{#if form.site === "other"}
				<input
					class="field"
					aria-label="Address of the search site"
					aria-describedby="{id}-site-help"
					autocomplete="off"
					spellcheck="false"
					placeholder="https://example.com/search?q=backsaw"
					bind:value={form.address}
					{@attach (input) => {
						input.setCustomValidity(
							titleSearch(form.address.trim(), "")
								? ""
								: 'Paste a full address that contains the word "backsaw".',
						);
					}}
				/>
			{/if}
			<p id="{id}-site-help" class="text-xs text-muted">
				{form.site === "other"
					? 'Search for "backsaw" on the site and paste the address of the results here.'
					: "Each entry gets a button that searches its title there, so that you can copy its score and duration."}
			</p>
		</div>
		<div class="flex flex-col gap-2">
			<label for="{id}-unit" class="text-sm leading-none font-medium select-none">
				Duration unit <span class="font-normal text-muted">(optional)</span>
			</label>
			<input
				id="{id}-unit"
				class="field"
				bind:value={form.unit}
				placeholder="h, min, p…"
				autocomplete="off"
			/>
		</div>
		<OptionGroup label="Icon" layout="grid" bind:value={form.icon} options={ICON_OPTIONS}>
			{#snippet render(option)}
				<BacklogIcon icon={option} name={form.name} />
				<span class="sr-only">{option || "First letter"}</span>
			{/snippet}
		</OptionGroup>
		<!-- A new backlog has no reviews yet, so the template waits for the edit. -->
		{#if backlog}
			<div class="flex flex-col gap-2 text-sm">
				<ReviewEditor
					label="Review template"
					class="max-h-64 min-h-24 overflow-y-auto"
					value={form.template}
					onInput={(text) => (form.template = text)}
				/>
				<p class="text-xs text-muted">
					A review starts with this text. The reviews that you already wrote do not change.
				</p>
			</div>
		{/if}
		<div class="flex justify-end gap-2">
			{#if onDelete}
				<button type="button" class="btn btn-ghost mr-auto -ml-3 text-danger" onclick={onDelete}>
					<Trash2Icon />
					Delete backlog
				</button>
			{/if}
			{#if hasOldDraft}
				<button
					type="button"
					class="btn btn-ghost"
					onclick={() => {
						reset();
						nameInput.focus();
					}}
				>
					Discard draft
				</button>
			{/if}
			<button
				type="submit"
				class="btn btn-primary"
				disabled={form.name.trim() === "" || submitting}
			>
				{backlog ? "Save" : "Create"}
			</button>
		</div>
	</form>
</Modal>
