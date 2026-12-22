<script lang="ts">
import ConfirmDialog from "$lib/components/confirm-dialog.svelte";
import type { DbEntry } from "$lib/db";

type Props = {
	entry: DbEntry | null;
	open: boolean;
	onConfirm: (id: number) => void;
	onDismiss?: () => void;
};

let { entry, open = $bindable(false), onConfirm, onDismiss }: Props = $props();
</script>

<ConfirmDialog
	bind:open
	{onDismiss}
	title="Delete entry?"
	confirmLabel="Delete"
	onConfirm={() => {
		if (entry) onConfirm(entry.id);
	}}
>
	{#if entry}
		<span class="italic">"{entry.title}"</span> will
		permanently be removed. <span class="font-bold">This cannot be undone.</span>
	{/if}
</ConfirmDialog>
