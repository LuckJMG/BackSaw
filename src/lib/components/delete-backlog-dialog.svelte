<script lang="ts">
import Modal from "$lib/components/modal.svelte";
import { type Backlog, deleteBacklog } from "$lib/db";

type Props = {
	open: boolean;
	backlog: Backlog;
	entryCount: number;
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
		open = false;
		onDeleted();
	} catch (e) {
		error = String(e);
	}
}
</script>

<Modal
	bind:open
	dismissible={false}
	role="alertdialog"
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
			<h2 id="{id}-title" class="text-lg font-medium">Delete "{backlog.name}"?</h2>
			<p id="{id}-description" class="text-sm text-muted-foreground">
				The backlog and its {entryCount}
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
					class="field h-9"
					bind:value={typedName}
					autocomplete="off"
					{@attach (input) => input.focus()}
				/>
				{#if error}
					<p role="alert" class="text-sm text-destructive">{error}</p>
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
					class="btn border-transparent bg-red-600 text-white hover:bg-red-700 focus-visible:border-destructive/40 focus-visible:ring-destructive/20"
					disabled={typedName !== backlog.name}
				>
					Delete backlog
				</button>
			{:else}
				<button type="submit" class="btn btn-outline text-destructive hover:text-destructive">
					Continue
				</button>
			{/if}
		</div>
	</form>
</Modal>
