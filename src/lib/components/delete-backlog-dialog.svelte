<script lang="ts">
import Modal from "#lib/components/modal.svelte";
import { type Backlog, deleteBacklog } from "#lib/db.ts";
import { errorText } from "#lib/errors.ts";

type Props = {
	open: boolean;
	backlog: Backlog;
	// Null if the entries did not load.
	entryCount: number | null;
	onDeleted: () => void;
};

let {
	open = $bindable(false),
	backlog,
	entryCount,
	onDeleted,
}: Props = $props();

const id = $props.id();
let warned = $state(false);
let typedName = $state("");
let error = $state<string | null>(null);
let deleted = false;

$effect(() => {
	if (!open) return;
	warned = false;
	typedName = "";
	error = null;
});

async function confirm() {
	if (typedName !== backlog.name) return;
	try {
		await deleteBacklog(backlog.id);
		deleted = true;
		open = false;
	} catch (e) {
		error = errorText(e);
	}
}
</script>

<Modal
	bind:open
	alert
	onClosed={() => {
		// This removes the view that holds the dialog.
		if (deleted) onDeleted();
	}}
	aria-labelledby="{id}-title"
	aria-describedby="{id}-description"
>
	<form
		class="grid gap-6"
		onsubmit={(e) => {
			e.preventDefault();
			if (warned) confirm();
			else warned = true;
		}}
	>
		<div class="grid gap-1.5">
			<h2 id="{id}-title" class="text-lg font-semibold">Delete "{backlog.name}"?</h2>
			<p id="{id}-description" class="text-sm text-muted">
				The backlog and
				{entryCount === null ? "all its" : `its ${entryCount}`}
				{entryCount === 1 ? "entry" : "entries"} will be permanently removed.
				<span class="font-bold">This cannot be undone.</span>
			</p>
		</div>
		{#if warned}
			<div class="grid gap-2">
				<label for="{id}-name" class="text-sm">
					Type <span class="font-bold select-text">{backlog.name}</span> to confirm
				</label>
				<input
					id="{id}-name"
					class="field"
					bind:value={typedName}
					autocomplete="off"
					{@attach (input) => input.focus()}
				/>
				{#if error}
					<p role="alert" class="text-sm text-danger">{error}</p>
				{/if}
			</div>
		{/if}
		<div class="flex justify-end gap-2">
			<button type="button" class="btn btn-outline" onclick={() => (open = false)}>
				Cancel
			</button>
			{#if warned}
				<button
					type="submit"
					class="btn btn-danger"
					disabled={typedName !== backlog.name}
				>
					Delete backlog
				</button>
			{:else}
				<button type="submit" class="btn btn-outline text-danger hover:text-danger">
					Continue
				</button>
			{/if}
		</div>
	</form>
</Modal>
