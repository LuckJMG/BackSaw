<script module lang="ts">
import type { BacklogIconName } from "#lib/components/backlog-icon.svelte";
import { SEARCH_PRESETS } from "#lib/search-site.ts";
import type { TagChanges } from "#lib/tags.ts";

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
	tags: TagChanges;
};
</script>

<script lang="ts">
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import XIcon from "@lucide/svelte/icons/x";
import { untrack } from "svelte";
import BacklogIcon, {
	BACKLOG_ICONS,
} from "#lib/components/backlog-icon.svelte";
import FoldSection, {
	isStoredOpen,
} from "#lib/components/fold-section.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import Popover from "#lib/components/popover.svelte";
import ReviewEditor from "#lib/components/review-editor.svelte";
import Select from "#lib/components/select.svelte";
import {
	addBacklog,
	type Backlog,
	type DbEntry,
	updateBacklog,
} from "#lib/db.ts";
import { loadDraft, saveDraft } from "#lib/drafts.ts";
import { errorText } from "#lib/errors.ts";
import { titleSearch } from "#lib/search-site.ts";
import { countTags, finalTags } from "#lib/tags.ts";
import { checkName } from "#lib/title.ts";

type Props = {
	open: boolean;
	// The backlog to edit. Without it, the dialog creates one.
	backlog?: Backlog;
	// The entries of that backlog, which hold its tags.
	entries?: DbEntry[];
	onSubmitted: (backlog: Backlog) => void;
	// Runs after a save that changes the tags.
	onTags?: (changes: TagChanges) => void;
	onDelete?: () => void;
};

let {
	open = $bindable(false),
	backlog,
	entries = [],
	onSubmitted,
	onTags,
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
	tags: {},
});
let form = $state({ ...stored(), ...loadDraft<Form>("backlog", backlogId) });
// The form without changes of the user. A form that differs from it is a draft.
let start = $state.raw(stored());
// The tags when the dialog opened, by name and with their number of entries. A save changes the
// entries while the dialog is still visible.
let tags = $state.raw<[tag: string, count: number][]>([]);
const newNames = $derived(
	finalTags(
		tags.map(([tag]) => tag),
		form.tags,
	),
);
const TAGS_KEY = "backlogTags";
let tagsOpen = $state(isStoredOpen(TAGS_KEY));
let hasOldDraft = $state(false);
let nameInput: HTMLInputElement;
let iconButton: HTMLButtonElement;
let iconsOpen = $state(false);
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

function changeTag(tag: string, name: string | null) {
	const { [tag]: _, ...others } = form.tags;
	form.tags = name === tag ? others : { ...others, [tag]: name };
}

// Another tag that has the new name of this one.
function joinedBy(tag: string) {
	const name = newNames.get(tag);
	const others = tags.map(([other]) => other).filter((other) => other !== tag);
	return name && others.some((other) => newNames.get(other) === name)
		? name
		: null;
}

const entryCount = (count: number) =>
	count === 1 ? "1 entry" : `${count} entries`;

function pickSite(option: SiteOption) {
	form.site = option;
	const preset = presetOf(option);
	if (preset && ["", presetUnit].includes(form.unit.trim()))
		form.unit = presetUnit = preset.unit;
}

// Each change saves the draft, because the window can close at any moment.
$effect(() => saveDraft("backlog", backlogId, isDraft() ? form : null));

$effect(() => {
	if (!open) return;
	error = null;
	untrack(() => {
		tags = [...countTags(entries)].toSorted((a, b) => a[0].localeCompare(b[0]));
		if (isDraft()) hasOldDraft = true;
		else reset();
		// A save applies the changes of a draft, so they must be in sight.
		tagsOpen = Object.keys(form.tags).length > 0 || isStoredOpen(TAGS_KEY);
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
		if (Object.keys(form.tags).length > 0) onTags?.($state.snapshot(form.tags));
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

<Modal bind:open wide aria-labelledby="{id}-title">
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
		<div class="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
			<label for="{id}-name" class="font-medium select-none">Name</label>
			<span id="{id}-icon" class="font-medium">Icon</span>
			<input
				id="{id}-name"
				class="field"
				bind:this={nameInput}
				bind:value={form.name}
				placeholder="Games, Books, Movies…"
				autocomplete="off"
			/>
			<Popover bind:open={iconsOpen} class="w-94 max-w-[calc(100vw-1rem)] p-2">
				{#snippet trigger()}
					<button
						bind:this={iconButton}
						type="button"
						class="btn btn-outline w-12 gap-1 px-0"
						aria-labelledby="{id}-icon"
						aria-haspopup="dialog"
						aria-expanded={iconsOpen}
						onclick={() => (iconsOpen = !iconsOpen)}
					>
						<BacklogIcon icon={form.icon} name={form.name} />
						<ChevronDownIcon class="text-muted" />
					</button>
				{/snippet}
				<div
					role="presentation"
					onclick={(e) => {
						// The arrow keys also send a click, without a pointer, and they must not close it.
						if (e.detail === 0) return;
						// The label selects its option after this event, and only while the option is in the page.
						setTimeout(() => {
							iconsOpen = false;
							iconButton.focus();
						});
					}}
				>
					<OptionGroup label="Icon" labelHidden layout="grid" bind:value={form.icon} options={ICON_OPTIONS}>
						{#snippet render(option)}
							<BacklogIcon icon={option} name={form.name} />
							<span class="sr-only">{option || "First letter"}</span>
						{/snippet}
					</OptionGroup>
				</div>
			</Popover>
		</div>
		<!-- The site also fills the unit. -->
		<div class="grid grid-cols-[3fr_2fr] gap-4">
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
			<div class="flex flex-col gap-2">
				<label for="{id}-unit" class="font-medium select-none">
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
			{#if form.site === "other"}
				<div class="col-span-full flex flex-col gap-2">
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
					<p id="{id}-site-help" class="text-xs text-muted">
						Search for "backsaw" on the site and paste the address of the results here.
					</p>
				</div>
			{/if}
		</div>
		<!-- A new backlog has no reviews yet, so the template waits for the edit. -->
		{#if backlog}
			<div class="flex flex-col gap-2 text-sm">
				<ReviewEditor
					label="Review template"
					class="max-h-24 min-h-24 overflow-y-auto"
					value={form.template}
					onInput={(text) => (form.template = text)}
				/>
			</div>
		{/if}
		{#if tags.length > 0}
			<FoldSection label="Tags ({tags.length})" storageKey={TAGS_KEY} bind:open={tagsOpen}>
				<ul class="col-span-full -m-1 flex max-h-48 flex-col gap-1 overflow-y-auto p-1">
					{#each tags as [tag, count] (tag)}
						{const name = $derived(Object.hasOwn(form.tags, tag) ? form.tags[tag] : tag)}
						{const joined = $derived(joinedBy(tag))}
						<li class="flex items-center gap-2">
							{#if name === null}
								<span class="min-w-0 flex-1 truncate text-muted">
									"{tag}" goes away from {entryCount(count)}
								</span>
								<button
									type="button"
									class="btn btn-ghost px-2"
									aria-label="Keep {tag}"
									onclick={() => changeTag(tag, tag)}
								>
									Keep
								</button>
							{:else}
								<input
									class="field flex-1"
									aria-label="Name of the tag {tag}"
									autocomplete="off"
									required
									{@attach checkName(() => name)}
									value={name}
									oninput={(e) => changeTag(tag, e.currentTarget.value)}
								/>
								<span class="w-28 shrink-0 truncate text-right text-muted tabular-nums">
									{joined ? `Joins "${joined}"` : entryCount(count)}
								</span>
								<button
									type="button"
									class="btn btn-ghost w-8 px-0"
									aria-label="Remove {tag}"
									title="Remove"
									onclick={() => changeTag(tag, null)}
								>
									<XIcon />
								</button>
							{/if}
						</li>
					{/each}
				</ul>
			</FoldSection>
		{/if}
		{#if error}
			<p role="alert" class="text-sm text-danger">{error}</p>
		{/if}
		<div class="flex justify-end gap-2">
			{#if onDelete}
				<button type="button" class="btn btn-ghost mr-auto -ml-3" onclick={onDelete}>
					<Trash2Icon class="text-danger" />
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
