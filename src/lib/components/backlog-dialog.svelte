<script lang="ts">
import Modal from "$lib/components/modal.svelte";
import { addBacklog, type Backlog, updateBacklog } from "$lib/db";

type Props = {
	open: boolean;
	// The backlog to edit. Without it, the dialog creates one.
	backlog?: Backlog;
	onSubmitted: (backlog: Backlog) => void;
};

let { open = $bindable(false), backlog, onSubmitted }: Props = $props();

const id = $props.id();
let name = $state("");
let unit = $state("");
let error = $state<string | null>(null);
let submitting = $state(false);

$effect(() => {
	if (!open) return;
	name = backlog?.name ?? "";
	unit = backlog?.unit ?? "";
	error = null;
});

async function submit() {
	submitting = true;
	error = null;
	const input = { name: name.trim(), unit: unit.trim() || null };
	try {
		const saved = backlog
			? await updateBacklog(backlog.id, input)
			: await addBacklog(input);
		open = false;
		onSubmitted(saved);
	} catch (e) {
		error = String(e);
	} finally {
		submitting = false;
	}
}
</script>

<Modal bind:open aria-labelledby="{id}-title">
	<h2 id="{id}-title" class="leading-none font-medium">
		{backlog ? "Edit backlog" : "New backlog"}
	</h2>
	<form
		class="flex flex-col gap-4"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<div class="flex flex-col gap-2">
			<label for="{id}-name" class="text-sm leading-none font-medium select-none">Name</label>
			<input
				id="{id}-name"
				class="field h-9"
				bind:value={name}
				placeholder="Games, Books, Movies…"
				autocomplete="off"
				aria-invalid={error !== null}
				aria-describedby={error ? `${id}-error` : undefined}
			/>
			{#if error}
				<p id="{id}-error" role="alert" class="text-sm text-destructive">{error}</p>
			{/if}
		</div>
		<div class="flex flex-col gap-2">
			<label for="{id}-unit" class="text-sm leading-none font-medium select-none">
				Duration unit <span class="font-normal text-muted-foreground">(optional)</span>
			</label>
			<input
				id="{id}-unit"
				class="field h-9"
				bind:value={unit}
				placeholder="hours, pages, minutes…"
				autocomplete="off"
			/>
		</div>
		<div class="flex justify-end">
			<button
				type="submit"
				class="btn btn-primary"
				disabled={name.trim() === "" || submitting}
			>
				{backlog ? "Save" : "Create"}
			</button>
		</div>
	</form>
</Modal>
