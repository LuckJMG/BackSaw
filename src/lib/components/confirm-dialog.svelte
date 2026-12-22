<script lang="ts">
import type { Snippet } from "svelte";
import Modal from "$lib/components/modal.svelte";

type Props = {
	open: boolean;
	title: string;
	confirmLabel: string;
	// Runs after the dialog closes, because it can change the text of the dialog.
	onConfirm: () => void;
	children: Snippet;
};

let {
	open = $bindable(false),
	title,
	confirmLabel,
	onConfirm,
	children,
}: Props = $props();

const id = $props.id();
let confirmed = false;
</script>

<Modal
	bind:open
	onClosed={() => {
		if (confirmed) onConfirm();
		confirmed = false;
	}}
	dismissible={false}
	role="alertdialog"
	aria-labelledby="{id}-title"
	aria-describedby="{id}-description"
>
	<div class="flex flex-col items-center gap-1.5 text-center sm:items-start sm:text-left">
		<h2 id="{id}-title" class="text-lg font-medium">{title}</h2>
		<p id="{id}-description" class="text-sm text-balance text-muted md:text-pretty">
			{@render children()}
		</p>
	</div>
	<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
		<button type="button" class="btn btn-outline" onclick={() => (open = false)}>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-danger"
			onclick={() => {
				confirmed = true;
				open = false;
			}}
		>
			{confirmLabel}
		</button>
	</div>
</Modal>
