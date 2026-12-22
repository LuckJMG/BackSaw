<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import type { Snippet } from "svelte";
import type { HTMLDialogAttributes } from "svelte/elements";
import { duration } from "#lib/motion.ts";

type Props = Omit<HTMLDialogAttributes, "open"> & {
	open: boolean;
	// Adds a close button and closes on backdrop click. Escape always closes.
	dismissible?: boolean;
	wide?: boolean;
	// Runs after the closing animation. A change to the content before it is visible.
	onClosed?: () => void;
	children: Snippet;
};

let {
	open = $bindable(false),
	dismissible = true,
	wide = false,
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
	inert={!open}
	class={[
		"m-auto w-full rounded-md border border-border bg-surface text-text shadow-2xl outline-none backdrop:bg-black/40",
		open
			? "animate-pop-in backdrop:animate-fade-in"
			: "animate-pop-out backdrop:animate-fade-out",
		dismissible
			? [
					"max-w-[calc(100%-2rem)] text-sm",
					wide ? "sm:max-w-xl" : "sm:max-w-md",
				]
			: "max-w-xs sm:max-w-lg",
	]}
	oncancel={(e) => {
		e.preventDefault();
		open = false;
	}}
	onclose={() => {
		// The browser can skip `cancel` on a repeated Escape.
		open = false;
		onClosed?.();
	}}
	onpointerdown={(e) => (pressedBackdrop = e.target === dialog)}
	onclick={(e) => {
		if (dismissible && pressedBackdrop && e.target === dialog) open = false;
	}}
>
	<div class="relative grid gap-6 p-6">
		{@render children()}
		{#if dismissible}
			<button
				type="button"
				class="btn btn-ghost absolute top-4 right-4 size-8 px-0"
				aria-label="Close"
				onclick={() => (open = false)}
			>
				<XIcon />
			</button>
		{/if}
	</div>
</dialog>
