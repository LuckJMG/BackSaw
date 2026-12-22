<script lang="ts">
import DownloadIcon from "@lucide/svelte/icons/download";
import KeyboardIcon from "@lucide/svelte/icons/keyboard";
import MonitorIcon from "@lucide/svelte/icons/monitor";
import MoonIcon from "@lucide/svelte/icons/moon";
import SunIcon from "@lucide/svelte/icons/sun";
import UploadIcon from "@lucide/svelte/icons/upload";
import { open as openFileDialog, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import ConfirmDialog from "#lib/components/confirm-dialog.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import { type Backlog, exportBacklogs, importBacklogs } from "#lib/db.ts";
import { loadMotion, MOTIONS, saveMotion } from "#lib/motion.ts";
import { applyTheme, loadTheme, THEMES } from "#lib/theme.ts";

type Props = {
	open?: boolean;
	onReplaced?: (backlogs: Backlog[]) => void;
	onShortcuts: () => void;
};

let { open = $bindable(false), onReplaced, onShortcuts }: Props = $props();

let theme = $state(loadTheme());
let motion = $state(loadMotion());
let busy = $state(false);
let error = $state<string | null>(null);
let importConfirmOpen = $state(false);
let pendingImportPath = $state<string | null>(null);
const id = $props.id();
let shortcutsNext = false;

async function exportJson() {
	error = null;
	busy = true;
	try {
		const path = await save({
			defaultPath: "backsaw.json",
			filters: [{ name: "JSON", extensions: ["json"] }],
		});
		if (!path) return;
		const json = await exportBacklogs();
		await writeTextFile(path, json).catch(() => {
			throw "Make sure that you can change files in that folder and that the disk has space, or choose a different folder.";
		});
		open = false;
	} catch (e) {
		error = `The export was not saved. ${e}`;
	} finally {
		busy = false;
	}
}

async function pickImportFile() {
	error = null;
	try {
		const picked = await openFileDialog({
			filters: [{ name: "JSON", extensions: ["json"] }],
		});
		if (!picked) return;
		pendingImportPath = picked;
		importConfirmOpen = true;
	} catch (e) {
		error = `The file dialog did not open. ${e}`;
	}
}

async function runImport() {
	if (!pendingImportPath) return;
	busy = true;
	try {
		const text = await readTextFile(pendingImportPath).catch(() => {
			throw "BackSaw cannot read the file. Make sure that it exists and that you can open it, or choose a different file.";
		});
		const result = await importBacklogs(text);
		onReplaced?.(result);
		open = false;
	} catch (e) {
		error = `Nothing was imported, and your backlogs did not change. ${e}`;
	} finally {
		busy = false;
	}
}
</script>

<Modal
	bind:open
	aria-labelledby={id}
	onClosed={() => {
		if (shortcutsNext) onShortcuts();
		shortcutsNext = false;
	}}
>
	<h2 {id} class="text-lg leading-none font-semibold">Settings</h2>
	<OptionGroup label="Theme" joined bind:value={theme} options={THEMES} onChange={applyTheme}>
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
	<OptionGroup label="Animations" joined bind:value={motion} options={MOTIONS} onChange={saveMotion}>
		{#snippet render(option)}
			<span class="capitalize">{option}</span>
		{/snippet}
	</OptionGroup>
	<div class="grid grid-cols-2 gap-2">
		<button
			type="button"
			class="btn btn-outline col-span-full"
			title="Keyboard shortcuts (?)"
			onclick={() => {
				shortcutsNext = true;
				open = false;
			}}
		>
			<KeyboardIcon />
			Keyboard shortcuts
		</button>
		<button type="button" class="btn btn-outline" disabled={busy} onclick={pickImportFile}>
			<UploadIcon />
			Import
		</button>
		<button type="button" class="btn btn-outline" disabled={busy} onclick={exportJson}>
			<DownloadIcon />
			Export
		</button>
		{#if error}
			<p role="alert" class="col-span-full text-danger select-text wrap-anywhere">{error}</p>
		{/if}
	</div>
</Modal>

<ConfirmDialog
	bind:open={importConfirmOpen}
	onConfirm={runImport}
	title="Replace all backlogs?"
	confirmLabel="Replace"
>
	All current backlogs and their entries will be permanently replaced with the contents of
	<span class="italic font-medium">{pendingImportPath ?? "the selected file"}</span>.
	<span class="font-bold">This cannot be undone.</span>
</ConfirmDialog>
