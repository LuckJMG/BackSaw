<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import type { Snippet } from "svelte";
import type { HTMLDialogAttributes } from "svelte/elements";

type Props = Omit<HTMLDialogAttributes, "open"> & {
	open: boolean;
	// Adds a close button and closes on backdrop click. Escape always closes.
	dismissible?: boolean;
	wide?: boolean;
	// Runs when the user closes the dialog, not when the parent sets `open`.
	onDismiss?: () => void;
	children: Snippet;
};

let {
	open = $bindable(false),
	dismissible = true,
	wide = false,
	onDismiss,
	children,
	...restProps
}: Props = $props();

let dialog: HTMLDialogElement;
// A text selection that ends on the backdrop must not close the dialog.
let pressedBackdrop = false;

$effect(() => {
	if (open) dialog.showModal();
	else dialog.close();
});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events (Escape is native) -->
<dialog
	bind:this={dialog}
	{...restProps}
	class={[
		"m-auto w-full rounded-md bg-surface text-text shadow-2xl outline-none open:animate-dialog-in backdrop:bg-black/40 open:backdrop:animate-fade-in",
		dismissible
			? [
					"max-w-[calc(100%-2rem)] text-sm",
					wide ? "sm:max-w-xl" : "sm:max-w-md",
				]
			: "max-w-xs sm:max-w-lg",
	]}
	onclose={() => {
		if (!open) return;
		open = false;
		onDismiss?.();
	}}
	onpointerdown={(e) => (pressedBackdrop = e.target === dialog)}
	onclick={(e) => {
		if (dismissible && pressedBackdrop && e.target === dialog) dialog.close();
	}}
>
	<div class="relative grid gap-6 p-6">
		{@render children()}
		{#if dismissible}
			<form method="dialog" class="contents">
				<button class="btn btn-ghost absolute top-4 right-4 size-8 px-0">
					<XIcon />
					<span class="sr-only">Close</span>
				</button>
			</form>
		{/if}
	</div>
</dialog>
