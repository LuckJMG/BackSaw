<script lang="ts">
import type { Snippet } from "svelte";
import Modal from "$lib/components/modal.svelte";

type Props = {
	open: boolean;
	title: string;
	confirmLabel: string;
	onConfirm: () => void;
	onDismiss?: () => void;
	children: Snippet;
};

let {
	open = $bindable(false),
	title,
	confirmLabel,
	onConfirm,
	onDismiss,
	children,
}: Props = $props();

const id = $props.id();
</script>

<Modal
	bind:open
	{onDismiss}
	dismissible={false}
	role="alertdialog"
	aria-labelledby="{id}-title"
	aria-describedby="{id}-description"
>
	<div class="flex flex-col items-center gap-1.5 text-center sm:items-start sm:text-left">
		<h2 id="{id}-title" class="text-lg font-medium">{title}</h2>
		<p id="{id}-description" class="text-sm text-balance text-muted-foreground md:text-pretty">
			{@render children()}
		</p>
	</div>
	<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
		<form method="dialog" class="contents">
			<button class="btn btn-outline">Cancel</button>
		</form>
		<button
			type="button"
			class="btn border-transparent bg-red-600 text-white hover:bg-red-700 focus-visible:border-destructive/40 focus-visible:ring-destructive/20"
			onclick={() => {
				onConfirm();
				open = false;
			}}
		>
			{confirmLabel}
		</button>
	</div>
</Modal>
