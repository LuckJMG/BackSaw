<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import { fly } from "svelte/transition";
import { returnFocus } from "#lib/focus.ts";
import { duration } from "#lib/motion.ts";

type Props = {
	message: string | null;
	// Adds a "Try again" button.
	onRetry?: () => void;
};

let { message = $bindable(), onRetry }: Props = $props();
</script>

<div
	class="pointer-events-none fixed inset-x-4 bottom-4 z-20 flex justify-center"
	role="alert"
>
	{#if message}
		<div
			{@attach returnFocus}
			transition:fly={{ y: 80, opacity: 1, duration: duration(150) }}
			class="pointer-events-auto flex max-w-xl items-start gap-2 rounded-md bg-danger py-1 pr-1 pl-4 text-on-solid shadow-lg"
		>
			<p class="py-1.5 select-text">{message}</p>
			{#if onRetry}
				<button type="button" class="btn shrink-0 hover:bg-on-solid/15" onclick={onRetry}>
					Try again
				</button>
			{/if}
			<button
				type="button"
				class="btn w-8 px-0 hover:bg-on-solid/15"
				aria-label="Close"
				title="Close"
				onclick={() => (message = null)}
			>
				<XIcon />
			</button>
		</div>
	{/if}
</div>
