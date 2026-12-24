<script lang="ts">
import { type EntryRating, RATING_LABELS } from "#lib/db.ts";

let { rating }: { rating: EntryRating } = $props();
</script>

<span
	class={[
		"inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
		// A pale fill is almost the same as the background of a selected row.
		rating > 1 && rating < 7 && "in-data-selected:inset-ring in-data-selected:inset-ring-border",
	]}
	style:background="var(--rating-{rating}-fill)"
	style:color="var(--rating-{rating}-text)"
>
	{RATING_LABELS[rating]}
</span>
