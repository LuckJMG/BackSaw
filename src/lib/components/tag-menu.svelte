<script lang="ts">
import PlusIcon from "@lucide/svelte/icons/plus";
import { type Snippet, tick } from "svelte";
import Checkbox from "#lib/components/checkbox.svelte";
import Popover from "#lib/components/popover.svelte";
import type { DbEntry } from "#lib/db.ts";
import { isComposing } from "#lib/shortcuts.ts";
import { countTags, findTag, searchTags } from "#lib/tags.ts";

type Props = {
	// The entries that change.
	entries: DbEntry[];
	// Every tag of the backlog.
	options: string[];
	onToggle: (tag: string, on: boolean) => void;
	// What the button shows.
	children: Snippet;
	class: string;
};

let {
	entries,
	options,
	onToggle,
	children,
	class: className,
}: Props = $props();

let open = $state(false);
let text = $state("");
let input = $state<HTMLInputElement>();

const counts = $derived(countTags(entries));
// By name, so that a click does not move the options.
const found = $derived(
	searchTags(options, text).toSorted((a, b) => a.localeCompare(b)),
);
const isNew = $derived(text.trim() !== "" && !findTag(options, text));

async function toggle() {
	open = !open;
	text = "";
	await tick();
	input?.focus();
}

function add() {
	const tag = findTag(options, text) ?? text.trim();
	if (tag) onToggle(tag, true);
	text = "";
	input?.focus();
}

function onkeydown(e: KeyboardEvent & { currentTarget: HTMLElement }) {
	const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
	if (!step || isComposing(e)) return;
	e.preventDefault();
	const items = [
		...e.currentTarget.querySelectorAll<HTMLElement>("input, button"),
	];
	items[items.indexOf(document.activeElement as HTMLElement) + step]?.focus();
}
</script>

<Popover bind:open class="w-64 p-1">
	{#snippet trigger()}
		<button
			type="button"
			class={className}
			aria-haspopup="dialog"
			aria-expanded={open}
			onclick={toggle}
		>
			{@render children()}
		</button>
	{/snippet}
	<div role="dialog" aria-label="Tags" tabindex="-1" {onkeydown}>
		<input
			bind:this={input}
			class="field mb-1"
			aria-label="Find or create a tag"
			placeholder="Find or create a tag"
			autocomplete="off"
			bind:value={text}
			onkeydown={(e) => {
				if (e.key !== "Enter" || isComposing(e)) return;
				e.preventDefault();
				add();
			}}
		/>
		<div class="max-h-64 overflow-y-auto">
			{#each found as tag (tag)}
				{const count = $derived(counts.get(tag) ?? 0)}
				<label
					class="flex h-8 items-center gap-2 rounded-sm px-2 hover:bg-hover"
					onchange={() => onToggle(tag, count < entries.length)}
				>
					<Checkbox checked={count === entries.length} partial={count > 0 && count < entries.length} />
					<span class="truncate">{tag}</span>
				</label>
			{/each}
			{#if isNew}
				<button
					type="button"
					class="flex h-8 w-full items-center gap-2 rounded-sm px-2 text-left -outline-offset-2 hover:bg-hover"
					onclick={add}
				>
					<PlusIcon class="size-4 shrink-0" />
					<span class="truncate">Create "{text.trim()}"</span>
				</button>
			{/if}
		</div>
	</div>
</Popover>
