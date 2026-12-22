<script lang="ts">
import ConfirmDialog from "#lib/components/confirm-dialog.svelte";
import type { DbEntry } from "#lib/db.ts";

type Props = {
	entries: DbEntry[];
	open: boolean;
	onConfirm: (ids: number[]) => void;
};

let { entries, open = $bindable(false), onConfirm }: Props = $props();
</script>

<ConfirmDialog
	bind:open
	title={entries.length === 1 ? "Delete entry?" : `Delete ${entries.length} entries?`}
	confirmLabel="Delete"
	onConfirm={() => onConfirm(entries.map((entry) => entry.id))}
>
	{#if entries.length === 1}
		<span class="italic">"{entries[0].title}"</span>
	{:else}
		{entries.length} entries
	{/if}
	will permanently be removed. <span class="font-bold">This cannot be undone.</span>
</ConfirmDialog>
