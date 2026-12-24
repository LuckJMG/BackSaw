<script lang="ts">
import type { Snippet } from "svelte";
import Modal from "#lib/components/modal.svelte";

type Props = {
	open: boolean;
	title: string;
	confirmLabel: string;
	// Only a delete gets the solid danger button.
	danger?: boolean;
	// Runs after the dialog closes, because it can change the text of the dialog.
	onConfirm: () => void;
	children: Snippet;
};

let {
	open = $bindable(false),
	title,
	confirmLabel,
	danger = false,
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
	alert
	aria-labelledby="{id}-title"
	aria-describedby="{id}-description"
>
	<div class="flex flex-col items-center gap-1.5 text-center sm:items-start sm:text-left">
		<h2 id="{id}-title" class="text-lg font-semibold">{title}</h2>
		<p id="{id}-description" class="text-sm text-pretty text-muted">
			{@render children()}
		</p>
	</div>
	<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
		<button type="button" class="btn btn-outline" onclick={() => (open = false)}>
			Cancel
		</button>
		<button
			type="button"
			class={["btn", danger ? "btn-danger" : "btn-primary"]}
			onclick={() => {
				confirmed = true;
				open = false;
			}}
		>
			{confirmLabel}
		</button>
	</div>
</Modal>
