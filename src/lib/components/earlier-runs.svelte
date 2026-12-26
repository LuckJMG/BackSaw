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
	onCancel?: () => void;
};

let { runs, open = $bindable(), onChange, onCancel }: Props = $props();

let list: HTMLElement;

// A click in History can open a run that is out of sight.
const show = (fields: HTMLElement) =>
	fields.closest("li")?.scrollIntoView({ block: "nearest" });

function period({ started, ended }: Run): string {
	if (!started && !ended) return "No dates";
	if (started === ended && started) return formatDate(started);
	return [started, ended].map((d) => (d ? formatDate(d) : "?")).join(" – ");
}
</script>

<section>
	<div class="mb-1 flex items-center justify-between gap-2">
		<h3 class="font-medium">Earlier runs</h3>
		{#if onCancel}
			<button type="button" class="btn btn-outline px-2" onclick={onCancel}>Cancel run</button>
		{/if}
	</div>
	<ul bind:this={list} class="-mx-2 divide-y divide-line">
		{#each runs as run, i (i)}
			{const change = (part: Partial<Run>) =>
				onChange(runs.with(i, { ...run, ...part }))}
			<li data-selected={open === i || undefined} class={[open === i && "rounded-md bg-nav-selected [--step-empty:var(--step-empty-selected)]"]}>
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
						{@attach show}
						transition:slide={{ duration: duration(150) }}
						onintroend={(e) => show(e.currentTarget)}
					>
						<RatingBar value={run.rating} onChange={(rating) => change({ rating })} />
						<div class="grid grid-cols-2 gap-4">
							<div class="min-w-0">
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
							<button
								type="button"
								class="btn btn-outline self-end px-2"
								onclick={() => {
									// The next run moves to this position.
									const beside = Math.min(i, runs.length - 2);
									open = null;
									onChange(runs.toSpliced(i, 1));
									refocus(() => list?.children[beside]?.querySelector("button"));
								}}
							>
								<Trash2Icon class="text-danger" />
								Delete run
							</button>
							<DateField
								label="Started"
								value={run.started}
								onChange={(started) => change({ started })}
							/>
							<DateField label="Ended" value={run.ended} onChange={(ended) => change({ ended })} />
						</div>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</section>
