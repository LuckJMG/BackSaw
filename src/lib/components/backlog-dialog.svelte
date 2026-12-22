<script lang="ts">
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import BacklogIcon, {
	BACKLOG_ICONS,
	type BacklogIconName,
} from "#lib/components/backlog-icon.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import ReviewEditor from "#lib/components/review-editor.svelte";
import { addBacklog, type Backlog, updateBacklog } from "#lib/db.ts";

type Props = {
	open: boolean;
	// The backlog to edit. Without it, the dialog creates one.
	backlog?: Backlog;
	onSubmitted: (backlog: Backlog) => void;
	onDelete?: () => void;
};

let {
	open = $bindable(false),
	backlog,
	onSubmitted,
	onDelete,
}: Props = $props();

// "" is the first letter of the name.
const ICON_OPTIONS = ["", ...BACKLOG_ICONS] as const;

const id = $props.id();
let name = $state("");
let unit = $state("");
let icon = $state<BacklogIconName | "">("");
let template = $state("");
let error = $state<string | null>(null);
let submitting = $state(false);

$effect(() => {
	if (!open) return;
	name = backlog?.name ?? "";
	unit = backlog?.unit ?? "";
	icon = BACKLOG_ICONS.find((i) => i === backlog?.icon) ?? "";
	template = backlog?.template ?? "";
	error = null;
});

async function submit() {
	submitting = true;
	error = null;
	const input = {
		name: name.trim(),
		unit: unit.trim() || null,
		icon: icon || null,
		template: template.trim() || null,
	};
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
	<h2 id="{id}-title" class="text-lg leading-none font-semibold">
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
				class="field"
				bind:value={name}
				placeholder="Games, Books, Movies…"
				autocomplete="off"
				aria-invalid={error !== null}
				aria-describedby={error ? `${id}-error` : undefined}
			/>
			{#if error}
				<p id="{id}-error" role="alert" class="text-sm text-danger">{error}</p>
			{/if}
		</div>
		<div class="flex flex-col gap-2">
			<label for="{id}-unit" class="text-sm leading-none font-medium select-none">
				Duration unit <span class="font-normal text-muted">(optional)</span>
			</label>
			<input
				id="{id}-unit"
				class="field"
				bind:value={unit}
				placeholder="h, min, pages…"
				autocomplete="off"
			/>
		</div>
		<OptionGroup label="Icon" grid bind:value={icon} options={ICON_OPTIONS}>
			{#snippet render(option)}
				<BacklogIcon icon={option} {name} />
				<span class="sr-only">{option || "First letter"}</span>
			{/snippet}
		</OptionGroup>
		<div class="flex flex-col gap-2 text-sm">
			<ReviewEditor
				label="Review template"
				class="max-h-64 min-h-24 overflow-y-auto"
				value={template}
				onInput={(text) => (template = text)}
			/>
			<p class="text-xs text-muted">
				A review starts with this text. The reviews that you already wrote do not change.
			</p>
		</div>
		<div class="flex justify-end">
			{#if onDelete}
				<button type="button" class="btn btn-ghost mr-auto -ml-3 text-danger" onclick={onDelete}>
					<Trash2Icon />
					Delete backlog
				</button>
			{/if}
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
