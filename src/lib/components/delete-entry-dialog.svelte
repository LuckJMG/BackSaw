<script lang="ts">
import ConfirmDialog from "#lib/components/confirm-dialog.svelte";
import type { DbEntry } from "#lib/db.ts";

type Props = {
	entry: DbEntry | null;
	open: boolean;
	onConfirm: (id: number) => void;
};

let { entry, open = $bindable(false), onConfirm }: Props = $props();
</script>

<ConfirmDialog
	bind:open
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
