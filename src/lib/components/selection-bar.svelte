<script lang="ts">
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import XIcon from "@lucide/svelte/icons/x";
import InterestLabel from "#lib/components/interest-label.svelte";
import Menu from "#lib/components/menu.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { ENTRY_INTERESTS, ENTRY_STATUSES, type EntryInput } from "#lib/db.ts";

type Props = {
	count: number;
	canSetInterest: boolean;
	onClear: () => void;
	onChange: (change: Partial<EntryInput>) => void;
	onDelete: () => void;
};

let { count, canSetInterest, onClear, onChange, onDelete }: Props = $props();
</script>

{#snippet actionLabel(text: string)}
	{text}
	<ChevronDownIcon class="hidden @lg:block" />
{/snippet}

<!-- It takes the place of the search, and stays in sight while the list scrolls. -->
<div
	role="group"
	aria-label="Selected entries"
	class="sticky top-0 z-10 -mx-2 -mt-2 flex items-center gap-2 bg-surface p-2"
>
	<button
		type="button"
		class="btn btn-ghost w-8 px-0"
		aria-label="Clear selection"
		title="Clear selection (Esc)"
		onclick={onClear}
	>
		<XIcon />
	</button>
	<span class="mr-auto font-medium whitespace-nowrap tabular-nums" role="status">
		{count} selected
	</span>
	<Menu
		label="Status"
		options={ENTRY_STATUSES}
		onPick={(status) => onChange({ status })}
		triggerProps={{ class: "btn btn-outline" }}
	>
		{#snippet render(status)}
			<StatusLabel {status} />
		{/snippet}
		{@render actionLabel("Status")}
	</Menu>
	<Menu
		label="Interest"
		options={ENTRY_INTERESTS}
		onPick={(interest) => onChange({ interest })}
		triggerProps={{ class: "btn btn-outline", disabled: !canSetInterest }}
	>
		{#snippet render(interest)}
			<InterestLabel {interest} />
		{/snippet}
		{@render actionLabel("Interest")}
	</Menu>
	<button
		type="button"
		class="btn btn-outline px-2 @lg:px-3"
		aria-label="Delete"
		title="Delete selection (Delete)"
		onclick={onDelete}
	>
		<Trash2Icon class="text-danger" />
		<span class="hidden @lg:inline">Delete</span>
	</button>
</div>
