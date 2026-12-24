<script lang="ts">
import { tick } from "svelte";
import { flip } from "svelte/animate";
import BacklogIcon from "#lib/components/backlog-icon.svelte";
import type { Backlog } from "#lib/db.ts";
import { duration } from "#lib/motion.ts";

type Props = {
	backlogs: Backlog[];
	// Without space for the names, only the symbols show.
	narrow: boolean;
	selectedId: number | undefined;
	onSelect: (id: number) => void;
	// Runs for each step of a drag.
	onMove: (backlogs: Backlog[]) => void;
	onMoved: () => void;
};

let { backlogs, narrow, selectedId, onSelect, onMove, onMoved }: Props =
	$props();

const DRAG_START = 4;
let list: HTMLElement;
let pressed: { id: number; y: number } | null = null;
let draggedId = $state<number | null>(null);
// The browser sends a click after a drag, and it must not select the backlog.
let wasDragged = false;

function moveTo(id: number, index: number) {
	const from = backlogs.findIndex((b) => b.id === id);
	const to = Math.max(0, Math.min(index, backlogs.length - 1));
	if (from === to) return false;
	const next = backlogs.toSpliced(from, 1);
	next.splice(to, 0, backlogs[from]);
	onMove(next);
	return true;
}

function drag(e: PointerEvent) {
	if (!pressed) return;
	if (draggedId === null && Math.abs(e.clientY - pressed.y) < DRAG_START)
		return;
	draggedId = pressed.id;
	wasDragged = true;
	// All rows have the same height. Their own boxes move during an animation.
	const offset = e.clientY - list.getBoundingClientRect().top + list.scrollTop;
	const last = list.lastElementChild as HTMLElement;
	const rowHeight = (last.offsetTop + last.offsetHeight) / backlogs.length;
	moveTo(pressed.id, Math.floor(offset / rowHeight));
}

function drop() {
	if (draggedId !== null) onMoved();
	// The click comes before the timeout.
	setTimeout(() => (wasDragged = false));
	pressed = null;
	draggedId = null;
}

async function moveWithKeys(
	e: KeyboardEvent & { currentTarget: HTMLElement },
	id: number,
	index: number,
) {
	const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
	if (!e.altKey || !step) return;
	e.preventDefault();
	const button = e.currentTarget;
	if (!moveTo(id, index + step)) return;
	onMoved();
	// The move in the document takes the focus away.
	await tick();
	button.focus();
}
</script>

<svelte:window onpointermove={drag} onpointerup={drop} onpointercancel={drop} />

<ul
	bind:this={list}
	class={[
		"relative flex min-h-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto",
		// A scrollbar would cover the symbols.
		narrow && "[scrollbar-width:none]",
	]}
>
	{#each backlogs as backlog, index (backlog.id)}
		<li
			animate:flip={{ duration: duration(150) }}
			class={["bg-app", draggedId === backlog.id && "z-10"]}
		>
			<button
				type="button"
				aria-current={backlog.id === selectedId ? "page" : undefined}
				title={backlog.name}
				aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
				onpointerdown={(e) => {
					if (e.button === 0) pressed = { id: backlog.id, y: e.clientY };
				}}
				onkeydown={(e) => moveWithKeys(e, backlog.id, index)}
				onclick={() => {
					if (!wasDragged) onSelect(backlog.id);
				}}
				class={[
					"btn btn-ghost w-full justify-start gap-2 overflow-hidden px-2 -outline-offset-2 aria-[current]:bg-nav-selected aria-[current]:text-text",
					draggedId !== null && "cursor-grabbing",
					draggedId === backlog.id && "bg-raised text-text shadow-md",
				]}
			>
				<BacklogIcon icon={backlog.icon} name={backlog.name} />
				<!-- The width in the open sidebar, so that the text does not change while the sidebar moves. -->
				<span
					class={[
						"w-[calc(var(--sidebar)-3.5rem)] shrink-0 truncate text-left",
						narrow ? "leave" : "arrive",
					]}
				>
					{backlog.name}
				</span>
			</button>
		</li>
	{/each}
</ul>
