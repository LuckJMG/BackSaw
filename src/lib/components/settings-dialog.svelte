<script lang="ts">
import DownloadIcon from "@lucide/svelte/icons/download";
import MonitorIcon from "@lucide/svelte/icons/monitor";
import MoonIcon from "@lucide/svelte/icons/moon";
import SunIcon from "@lucide/svelte/icons/sun";
import UploadIcon from "@lucide/svelte/icons/upload";
import { open as openFileDialog, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import ConfirmImportDialog from "$lib/components/confirm-import-dialog.svelte";
import Modal from "$lib/components/modal.svelte";
import OptionGroup from "$lib/components/option-group.svelte";
import { type Backlog, exportBacklogs, importBacklogs } from "$lib/db";
import { applyTheme, loadTheme, THEMES } from "$lib/theme";

type Props = {
	open?: boolean;
	onReplaced?: (backlogs: Backlog[]) => void;
};

let { open = $bindable(false), onReplaced }: Props = $props();

let theme = $state(loadTheme());
let busy = $state(false);
let error = $state<string | null>(null);
let importConfirmOpen = $state(false);
let pendingImportPath = $state<string | null>(null);
const id = $props.id();

async function exportJson() {
	error = null;
	busy = true;
	try {
		const path = await save({
			defaultPath: "backsaw.json",
			filters: [{ name: "JSON", extensions: ["json"] }],
		});
		if (!path) return;
		await writeTextFile(path, await exportBacklogs());
		open = false;
	} catch (e) {
		error = e instanceof Error ? e.message : String(e);
	} finally {
		busy = false;
	}
}

async function pickImportFile() {
	error = null;
	try {
		const picked = await openFileDialog({
			multiple: false,
			filters: [{ name: "JSON", extensions: ["json"] }],
		});
		if (!picked || Array.isArray(picked)) return;
		pendingImportPath = picked;
		importConfirmOpen = true;
	} catch (e) {
		error = e instanceof Error ? e.message : String(e);
	}
}

async function runImport() {
	if (!pendingImportPath) return;
	busy = true;
	try {
		const text = await readTextFile(pendingImportPath);
		const result = await importBacklogs(text);
		onReplaced?.(result);
		pendingImportPath = null;
		open = false;
	} catch (e) {
		error = e instanceof Error ? e.message : String(e);
	} finally {
		busy = false;
	}
}
</script>

<Modal bind:open aria-labelledby={id}>
	<h2 {id} class="text-lg leading-none font-semibold">Settings</h2>
	<OptionGroup label="Theme" bind:value={theme} options={THEMES} onChange={applyTheme}>
		{#snippet render(option)}
			{#if option === "system"}
				<MonitorIcon class="size-4" />
			{:else if option === "light"}
				<SunIcon class="size-4" />
			{:else}
				<MoonIcon class="size-4" />
			{/if}
			<span class="capitalize">{option}</span>
		{/snippet}
	</OptionGroup>
	<div class="flex flex-col gap-3">
		<button
			type="button"
			class="btn btn-outline h-auto justify-start py-4"
			disabled={busy}
			onclick={exportJson}
		>
			<DownloadIcon />
			<div class="flex flex-col items-start text-left">
				<span class="font-medium">Export JSON</span>
				<span class="text-xs text-muted font-normal">
					Save all backlogs to a file
				</span>
			</div>
		</button>
		<button
			type="button"
			class="btn btn-outline h-auto justify-start py-4"
			disabled={busy}
			onclick={pickImportFile}
		>
			<UploadIcon />
			<div class="flex flex-col items-start text-left">
				<span class="font-medium">Import JSON</span>
				<span class="text-xs text-muted font-normal">
					Replace all backlogs with the contents of a file
				</span>
			</div>
		</button>
		{#if error}
			<p class="text-sm text-danger">{error}</p>
		{/if}
	</div>
</Modal>

<ConfirmImportDialog
	bind:open={importConfirmOpen}
	path={pendingImportPath}
	onConfirm={runImport}
	onDismiss={() => (pendingImportPath = null)}
/>
