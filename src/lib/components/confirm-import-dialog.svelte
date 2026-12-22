<script lang="ts">
import ConfirmDialog from "$lib/components/confirm-dialog.svelte";

type Props = {
	path: string | null;
	open: boolean;
	onConfirm: () => void;
	onDismiss?: () => void;
};

let { path, open = $bindable(false), onConfirm, onDismiss }: Props = $props();
</script>

<ConfirmDialog
	bind:open
	{onConfirm}
	{onDismiss}
	title="Replace all backlogs?"
	confirmLabel="Replace"
>
	All current backlogs and their entries will be permanently replaced with the contents of
	<span class="italic font-medium">{path ?? "the selected file"}</span>.
	<span class="font-bold">This cannot be undone.</span>
</ConfirmDialog>
