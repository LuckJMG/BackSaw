<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import type { Snippet } from "svelte";
import type { HTMLDialogAttributes } from "svelte/elements";
import { duration } from "#lib/motion.ts";

type Props = Omit<HTMLDialogAttributes, "open"> & {
	open: boolean;
	// A question that needs an answer: it is small, and only its buttons and Escape close it.
	alert?: boolean;
	wide?: boolean;
	// Nothing closes it and nothing in it works, for example while a window of the system waits.
	locked?: boolean;
	// Runs after the closing animation. A change to the content before it is visible.
	onClosed?: () => void;
	children: Snippet;
};

let {
	open = $bindable(false),
	alert = false,
	wide = false,
	locked = false,
	onClosed,
	children,
	...restProps
}: Props = $props();

let dialog: HTMLDialogElement;
// A text selection that ends on the backdrop must not close the dialog.
let pressedBackdrop = false;

$effect(() => {
	if (open) {
		// The dialog can open again before it finishes closing.
		if (!dialog.open) dialog.showModal();
		return;
	}
	if (!dialog.open) return;
	// The browser hides a closed dialog at once, so the animation comes first.
	const timer = setTimeout(() => dialog.close(), duration(100));
	return () => clearTimeout(timer);
});
</script>

<!-- Each way to close goes through `open`, so that all of them animate. -->
<!-- svelte-ignore a11y_click_events_have_key_events (Escape is native) -->
<dialog
	bind:this={dialog}
	{...restProps}
	role={alert ? "alertdialog" : undefined}
	inert={!open || locked}
	class={[
		"m-auto w-full rounded-md border border-border bg-surface text-text shadow-2xl outline-none backdrop:bg-black/40",
		open
			? "animate-pop-in backdrop:animate-fade-in"
			: "animate-pop-out backdrop:animate-fade-out",
		alert
			? "max-w-xs sm:max-w-lg"
			: [
					"max-w-[calc(100%-2rem)] text-sm",
					// The five statuses of a new entry fit in one line.
					wide ? "sm:max-w-146" : "sm:max-w-md",
				],
	]}
	oncancel={(e) => {
		e.preventDefault();
		if (!locked) open = false;
	}}
	onclose={() => {
		// The browser can skip `cancel` on a repeated Escape.
		if (locked) {
			dialog.showModal();
			return;
		}
		open = false;
		onClosed?.();
	}}
	onpointerdown={(e) => (pressedBackdrop = e.target === dialog)}
	onclick={(e) => {
		if (!alert && pressedBackdrop && e.target === dialog) open = false;
	}}
>
	<div class="relative grid gap-6 p-6">
		{@render children()}
		{#if !alert}
			<button
				type="button"
				class="btn btn-ghost absolute top-4 right-4 size-8 px-0"
				aria-label="Close"
				title="Close (Esc)"
				disabled={locked}
				onclick={() => (open = false)}
			>
				<XIcon />
			</button>
		{/if}
	</div>
</dialog>
