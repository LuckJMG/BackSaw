<script lang="ts">
import Modal from "#lib/components/modal.svelte";
import { SHORTCUTS } from "#lib/shortcuts.ts";

let { open = $bindable(false) }: { open: boolean } = $props();

const id = $props.id();
// Three groups on the left and four on the right have almost the same height.
const COLUMNS = [SHORTCUTS.slice(0, 3), SHORTCUTS.slice(3)];
</script>

<Modal bind:open wide aria-labelledby={id}>
	<h2 {id} class="text-lg leading-none font-semibold">Keyboard shortcuts</h2>
	<div class="grid gap-x-8 gap-y-6 sm:grid-cols-2">
		{#each COLUMNS as groups, i (i)}
			<div class="flex flex-col gap-6">
				{#each groups as { title, actions } (title)}
					<section>
						<h3 class="mb-2 text-xs font-medium text-muted">{title}</h3>
						<dl class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2">
							{#each actions as [action, keys] (action)}
								<dt>{action}</dt>
								<dd class="flex items-center justify-end gap-2">
									{#each keys.split(" ") as part (part)}
										{#if part === "to"}
											<span class="text-muted">to</span>
										{:else}
											<span class="flex gap-1">
												{#each part.split("+") as key (key)}
													<kbd
														class="flex h-6 min-w-6 items-center justify-center rounded-sm border border-border bg-app px-1.5 font-sans text-xs font-medium"
													>
														{key}
													</kbd>
												{/each}
											</span>
										{/if}
									{/each}
								</dd>
							{/each}
						</dl>
					</section>
				{/each}
			</div>
		{/each}
	</div>
</Modal>
