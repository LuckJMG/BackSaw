<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import Popover from "#lib/components/popover.svelte";
import { isComposing } from "#lib/shortcuts.ts";
import { findTag, searchTags } from "#lib/tags.ts";

type Props = {
	value: string[];
	// Every tag of the backlog.
	options: string[];
	onChange: (value: string[]) => void;
};

let { value, options, onChange }: Props = $props();

const id = $props.id();
let input: HTMLInputElement;
let text = $state("");
let wanted = $state(false);
// No option is current until the user goes to one, because the text can be a new tag.
let current = $state(-1);

const found = $derived(
	searchTags(options, text).filter((tag) => !value.includes(tag)),
);
const isNew = $derived(
	text.trim() !== "" && !findTag([...value, ...options], text),
);
const count = $derived(found.length + (isNew ? 1 : 0));
const open = $derived(wanted && count > 0);

function show() {
	wanted = true;
	current = -1;
}

// The form of a tag that exists wins over the one that the user typed.
function add(name: string) {
	const tag = findTag([...value, ...options], name) ?? name.trim();
	text = "";
	wanted = false;
	if (tag && !value.includes(tag)) onChange([...value, tag]);
}

function remove(tag: string) {
	onChange(value.filter((other) => other !== tag));
	input.focus();
}

function onkeydown(e: KeyboardEvent) {
	if (isComposing(e)) return;
	const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
	if (step) {
		if (!open) show();
		// Above the first option, the text of the user is the current one again.
		current = Math.max(-1, Math.min(count - 1, current + step));
	} else if (e.key === "Enter" && open && current >= 0)
		add(found[current] ?? text);
	else if (e.key === "Enter" && text.trim()) add(text);
	else if (e.key === "Backspace" && !text && value.length > 0)
		onChange(value.slice(0, -1));
	else if (e.key === "Escape" && (open || text)) {
		// Escape closes only the list, not the panel or the dialog around it.
		e.stopPropagation();
		wanted = false;
		text = "";
	} else return;
	e.preventDefault();
}
</script>

{#snippet option(i: number, name: string, label: string)}
	<!-- The focus stays in the field, so that the user can continue to type. -->
	<button
		type="button"
		id="{id}-{i}"
		role="option"
		tabindex="-1"
		aria-selected={i === current}
		class="flex h-8 w-full items-center rounded-sm px-2 text-left hover:bg-hover aria-selected:bg-selected"
		{@attach (node) => {
			if (i === current) node.scrollIntoView({ block: "nearest" });
		}}
		onpointerdown={(e) => e.preventDefault()}
		onmousedown={(e) => e.preventDefault()}
		onclick={() => add(name)}
	>
		<span class="truncate">{label}</span>
	</button>
{/snippet}

<div class="col-span-full flex min-w-0 flex-col gap-2 font-medium">
	<label for={id}>Tags</label>
	<Popover bind:open={() => open, (open) => (wanted = open)} fill class="max-h-64 overflow-y-auto p-1">
		{#snippet trigger()}
			<div
				class="flex min-h-8 flex-wrap gap-1 rounded-md border border-border bg-surface p-0.75 outline-offset-2 outline-text has-[input:focus-visible]:outline-2"
			>
				{#each value as tag (tag)}
					<span class="flex h-6 max-w-full items-center rounded-sm border border-border pl-2 text-xs">
						<span class="truncate" title={tag}>{tag}</span>
						<button
							type="button"
							class="flex h-full shrink-0 items-center px-1.5 text-muted -outline-offset-2 hover:text-text"
							aria-label="Remove {tag}"
							title="Remove"
							onclick={() => remove(tag)}
						>
							<XIcon class="size-3" />
						</button>
					</span>
				{/each}
				<input
					bind:this={input}
					{id}
					class="h-6 min-w-20 flex-1 bg-transparent px-1.5 font-normal outline-none placeholder:text-muted"
					name="tags"
					role="combobox"
					aria-autocomplete="list"
					aria-expanded={open}
					aria-controls={open ? `${id}-list` : undefined}
					aria-activedescendant={open && current >= 0 ? `${id}-${current}` : undefined}
					placeholder={value.length === 0 ? "Genre, mood, place…" : undefined}
					autocomplete="off"
					bind:value={text}
					onclick={show}
					oninput={show}
					onblur={() => {
						// The text would get lost without a message.
						add(text);
					}}
					{onkeydown}
				/>
			</div>
		{/snippet}
		<div id="{id}-list" role="listbox" aria-label="Tags">
			{#each found as tag, i (tag)}
				{@render option(i, tag, tag)}
			{/each}
			{#if isNew}
				{@render option(found.length, text, `Create "${text.trim()}"`)}
			{/if}
		</div>
	</Popover>
</div>
