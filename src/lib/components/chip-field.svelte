<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import Popover from "#lib/components/popover.svelte";
import { isComposing } from "#lib/shortcuts.ts";

type Props = {
	label: string;
	placeholder: string;
	value: string[];
	// What a chip shows. A link has a line below it.
	show?: (item: string) => { name: string; address: string | null };
	suggest: (text: string) => string[];
	// If the list offers the text as a new name.
	isNew?: (text: string) => boolean;
	// The value with what the user wrote, or with the suggestion that they chose.
	add: (text: string, suggestion?: string) => string[];
	onChange: (value: string[]) => void;
	onfocus?: () => void;
};

let {
	label,
	placeholder,
	value,
	show = (name) => ({ name, address: null }),
	suggest,
	isNew = () => false,
	add,
	onChange,
	onfocus,
}: Props = $props();

const id = $props.id();
let input: HTMLInputElement;
let text = $state("");
let wanted = $state(false);
// No option is current until the user goes to one, because the text can be a new name.
let current = $state(-1);

const found = $derived(suggest(text));
const offersNew = $derived(isNew(text));
const count = $derived(found.length + (offersNew ? 1 : 0));
const open = $derived(wanted && count > 0);

function openList() {
	wanted = true;
	current = -1;
}

function save(suggestion?: string) {
	const next = add(text, suggestion);
	text = "";
	wanted = false;
	if (next !== value) onChange(next);
}

function remove(item: string) {
	onChange(value.filter((other) => other !== item));
	input.focus();
}

function onkeydown(e: KeyboardEvent) {
	if (isComposing(e)) return;
	const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
	if (step) {
		if (!open) openList();
		// Above the first option, the text of the user is the current one again.
		current = Math.max(-1, Math.min(count - 1, current + step));
	} else if (e.key === "Enter" && open && current >= 0) save(found[current]);
	else if (e.key === "Enter" && text.trim()) save();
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

{#snippet option(i: number, label: string, suggestion?: string)}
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
		onclick={() => save(suggestion)}
	>
		<span class="truncate">{label}</span>
	</button>
{/snippet}

<div class="col-span-full flex min-w-0 flex-col gap-2 font-medium">
	<label for={id}>{label}</label>
	<Popover bind:open={() => open, (open) => (wanted = open)} fill class="max-h-64 overflow-y-auto p-1">
		{#snippet trigger()}
			<div
				class="flex min-h-8 flex-wrap gap-1 rounded-md border border-border bg-surface p-0.75 outline-offset-2 outline-text has-[input:focus-visible]:outline-2"
			>
				{#each value as item (item)}
					{const { name, address } = $derived(show(item))}
					<span class="flex h-6 max-w-full items-center rounded-sm border border-border pl-2 text-xs">
						<span class={["truncate", address && "underline"]} title={address ?? name}>{name}</span>
						<button
							type="button"
							class="flex h-full shrink-0 items-center px-1.5 text-muted -outline-offset-2 hover:text-text"
							aria-label="Remove {name}"
							title="Remove"
							onclick={() => remove(item)}
						>
							<XIcon class="size-3" />
						</button>
					</span>
				{/each}
				<input
					bind:this={input}
					{id}
					class="h-6 min-w-20 flex-1 bg-transparent px-1.5 font-normal outline-none placeholder:text-muted"
					name={label.toLowerCase()}
					role="combobox"
					aria-autocomplete="list"
					aria-expanded={open}
					aria-controls={open ? `${id}-list` : undefined}
					aria-activedescendant={open && current >= 0 ? `${id}-${current}` : undefined}
					placeholder={value.length === 0 ? placeholder : undefined}
					autocomplete="off"
					bind:value={text}
					{onfocus}
					onclick={openList}
					oninput={openList}
					onblur={() => {
						// The text would get lost without a message.
						save();
					}}
					{onkeydown}
				/>
			</div>
		{/snippet}
		<div id="{id}-list" role="listbox" aria-label={label}>
			{#each found as name, i (name)}
				{@render option(i, name, name)}
			{/each}
			{#if offersNew}
				{@render option(found.length, `Create "${text.trim()}"`)}
			{/if}
		</div>
	</Popover>
</div>
