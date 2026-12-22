<script lang="ts">
import XIcon from "@lucide/svelte/icons/x";
import { fly } from "svelte/transition";
import { duration } from "#lib/motion.ts";

type Props = {
	message: string | null;
};

let { message = $bindable() }: Props = $props();
</script>

<div
	class="pointer-events-none fixed inset-x-4 bottom-4 z-20 flex justify-center"
	role="alert"
>
	{#if message}
		<div
			transition:fly={{ y: 80, opacity: 1, duration: duration(150) }}
			class="pointer-events-auto flex max-w-xl items-start gap-2 rounded-md bg-danger py-1 pr-1 pl-4 text-on-solid shadow-lg"
		>
			<p class="py-1.5 select-text">{message}</p>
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
