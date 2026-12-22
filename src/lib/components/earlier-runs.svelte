<script lang="ts">
import Trash2Icon from "@lucide/svelte/icons/trash-2";
import { slide } from "svelte/transition";
import DateField from "#lib/components/date-field.svelte";
import RatingBar from "#lib/components/rating-bar.svelte";
import RatingChip from "#lib/components/rating-chip.svelte";
import Select from "#lib/components/select.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import { formatDate } from "#lib/dates.ts";
import { RUN_STATUSES, type Run } from "#lib/db.ts";
import { refocus } from "#lib/focus.ts";
import { duration } from "#lib/motion.ts";

type Props = {
	runs: Run[];
	// The position of the run that shows its fields.
	open: number | null;
	onChange: (runs: Run[]) => void;
};

let { runs, open = $bindable(), onChange }: Props = $props();

let list: HTMLElement;

function period({ started, ended }: Run): string {
	if (!started && !ended) return "No dates";
	if (started === ended && started) return formatDate(started);
	return [started, ended].map((d) => (d ? formatDate(d) : "?")).join(" – ");
}
</script>

<section>
	<h3 class="mb-1 font-medium">Earlier runs</h3>
	<ul bind:this={list} class="-mx-2 divide-y divide-line">
		{#each runs as run, i (i)}
			{const change = (part: Partial<Run>) =>
				onChange(runs.with(i, { ...run, ...part }))}
			<li>
				<button
					type="button"
					class="flex h-13 w-full items-center justify-between gap-2 rounded-md px-2 text-left -outline-offset-2 hover:bg-text/5"
					aria-expanded={open === i}
					onclick={() => (open = open === i ? null : i)}
				>
					<span class="min-w-0">
						<StatusLabel status={run.status} />
						<span class="block truncate text-xs text-muted tabular-nums">{period(run)}</span>
					</span>
					{#if run.rating}
						<RatingChip rating={run.rating} />
					{/if}
				</button>
				{#if open === i}
					<div
						class="flex flex-col gap-4 px-2 pt-2 pb-4"
						role="group"
						aria-label="Earlier run"
						transition:slide={{ duration: duration(150) }}
					>
						<RatingBar value={run.rating} onChange={(rating) => change({ rating })} />
						<div class="grid grid-cols-2 gap-4">
							<!-- The dates start a new row, because they belong together. -->
							<div class="col-span-full w-1/2 pr-2">
								<Select
									label="Status"
									value={run.status}
									options={RUN_STATUSES}
									onChange={(status) => change({ status })}
								>
									{#snippet render(status)}
										<StatusLabel {status} />
									{/snippet}
								</Select>
							</div>
							<DateField
								label="Started"
								value={run.started}
								onChange={(started) => change({ started })}
							/>
							<DateField label="Ended" value={run.ended} onChange={(ended) => change({ ended })} />
						</div>
						<button
							type="button"
							class="btn btn-ghost -ml-3 self-start text-danger hover:text-danger"
							onclick={() => {
								// The next run moves to this position.
								const beside = Math.min(i, runs.length - 2);
								open = null;
								onChange(runs.toSpliced(i, 1));
								refocus(() => list?.children[beside]?.querySelector("button"));
							}}
						>
							<Trash2Icon />
							Delete run
						</button>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</section>
