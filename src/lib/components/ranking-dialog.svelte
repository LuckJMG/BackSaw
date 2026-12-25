<script lang="ts">
import UndoIcon from "@lucide/svelte/icons/undo-2";
import Modal from "#lib/components/modal.svelte";
import type { DbEntry } from "#lib/db.ts";
import { refocus } from "#lib/focus.ts";
import {
	endedEntries,
	Placement,
	questionsLeft,
	rankedIds,
	type Step,
} from "#lib/ranking.ts";
import { hasModifier } from "#lib/shortcuts.ts";

type Props = {
	entries: DbEntry[];
	// Runs each time that an entry gets its place, so that a closed dialog loses only the last one.
	onRank: (ids: number[]) => void;
	// Runs with the last entry that got its place, or with the one of the open question. Also without any question.
	onClosed: (id: number) => void;
};

let { entries, onRank, onClosed }: Props = $props();

// Nobody reads a question in this time, so an answer in it is a second press for the one before.
const READ_MS = 400;

const id = $props.id();
let open = $state(false);
let queue = $state.raw<number[]>([]);
let placement = $state.raw(new Placement([], new Set()));
// One for each question, so that "Back" also reaches the entries that already have a place.
let steps = $state.raw<Step[]>([]);
let better = $state<HTMLElement>();

const step = $derived(steps.at(-1));
let askedAt = 0;
$effect(() => {
	if (step) askedAt = performance.now();
});
const titles = $derived(
	step
		? placement
				.question(step)
				.map((asked) => entries.find((e) => e.id === asked)?.title)
		: [],
);

export function start(ids: number[]) {
	const ranking = rankedIds(entries);
	queue = ids;
	placement = new Placement(
		ids,
		new Set(endedEntries(entries).map((e) => e.id)),
	);
	const first = placement.start(ranking);
	// The first entry of a ranking has nothing to compare with.
	if (first.ranking !== ranking) onRank(first.ranking);
	if (placement.isFinished(first)) {
		// The used button goes away, and no dialog opens to give the focus back.
		onClosed(ids[0]);
		return;
	}
	steps = [first];
	open = true;
}

function answer(isBetter: boolean) {
	// An answer can come while the dialog closes.
	if (!step || !open) return;
	if (performance.now() - askedAt < READ_MS) return;
	const next = placement.answer(step, isBetter);
	if (next.ranking !== step.ranking) onRank(next.ranking);
	// The last question stays until the dialog is closed.
	if (placement.isFinished(next)) open = false;
	else steps = [...steps, next];
}

function back() {
	const previous = steps.at(-2);
	if (!step || !previous) return;
	if (previous.ranking !== step.ranking) onRank(previous.ranking);
	steps = steps.slice(0, -1);
	// The first question disables the button.
	refocus(() => better);
}

function onkeydown(e: KeyboardEvent) {
	const isArrow = e.key === "ArrowUp" || e.key === "ArrowDown";
	if (hasModifier(e)) return;
	// A held key must not answer the next question too.
	if (e.repeat && (isArrow || e.key === "Enter")) e.preventDefault();
	else if (isArrow) {
		e.preventDefault();
		answer(e.key === "ArrowUp");
	}
}
</script>

<!-- Two lines each, so that a long title does not move the buttons under the pointer. -->
{#snippet title(text: string | undefined)}
	<span class="flex h-14 items-center justify-center" title={text}>
		<span class="line-clamp-2 text-lg font-semibold text-text wrap-anywhere">{text}</span>
	</span>
{/snippet}

{#snippet key(name: string)}
	<kbd class="rounded-sm border border-border bg-app px-1.5 font-sans text-xs text-muted" aria-hidden="true">{name}</kbd>
{/snippet}

<Modal
	bind:open
	aria-labelledby="{id}-question"
	{onkeydown}
	onClosed={() => onClosed(queue[step?.done ?? 0])}
>
	{#if step}
		<p class="text-muted tabular-nums">
			{queue.length > 1 ? `Entry ${step.done + 1} of ${queue.length}` : "Ranking"}
		</p>
		<h2 id="{id}-question" class="text-center font-normal text-muted" aria-live="polite">
			Is
			{@render title(titles[0])}
			better than
			{@render title(titles[1])}
		</h2>
		<div class="grid gap-2">
			<button bind:this={better} type="button" class="btn btn-outline h-10" onclick={() => answer(true)}>
				Better {@render key("↑")}
			</button>
			<button type="button" class="btn btn-outline h-10" onclick={() => answer(false)}>
				Worse {@render key("↓")}
			</button>
		</div>
		<div class="flex items-center justify-between">
			<button type="button" class="btn btn-ghost -ml-3" disabled={steps.length < 2} onclick={back}>
				<UndoIcon />
				Back
			</button>
			<span class="text-muted tabular-nums">
				{questionsLeft(step) === 1 ? "Last question" : `${questionsLeft(step)} questions left at most`}
			</span>
		</div>
	{/if}
</Modal>
