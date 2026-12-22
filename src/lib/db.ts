import { invoke } from "@tauri-apps/api/core";

export const ENTRY_STATUSES = [
	"pending",
	"active",
	"dropped",
	"finished",
	"completed",
] as const;

export type EntryStatus = (typeof ENTRY_STATUSES)[number];

export const RUN_STATUSES = ["dropped", "finished", "completed"] as const;

export function isEnded(status: EntryStatus): boolean {
	return status !== "pending" && status !== "active";
}

export const ENTRY_INTERESTS = ["low", "neutral", "high"] as const;

export type EntryInterest = (typeof ENTRY_INTERESTS)[number];

export const RATING_VALUES = [1, 2, 3, 4, 5, 6, 7] as const;

export type EntryRating = (typeof RATING_VALUES)[number];

export const RATING_LABELS: Record<EntryRating, string> = {
	1: "Blasphemy",
	2: "Horrible",
	3: "Bad",
	4: "Neutral",
	5: "Good",
	6: "Excellent",
	7: "Masterpiece",
};

export const STATUS_RANK: Record<EntryStatus, number> = {
	pending: 0,
	active: 1,
	dropped: 2,
	finished: 3,
	completed: 4,
};

export const INTEREST_RANK: Record<EntryInterest, number> = {
	high: 0,
	neutral: 1,
	low: 2,
};

export const INTEREST_MULTIPLIER: Record<EntryInterest, number> = {
	neutral: 1.0,
	high: 1.2,
	low: 0.8,
};

// One time that the user went through an entry and ended it.
export type Run = {
	status: (typeof RUN_STATUSES)[number];
	started: string | null;
	ended: string | null;
	// The rating of the entry when the next run started.
	rating: EntryRating | null;
};

export type EntryInput = {
	title: string;
	rating: EntryRating | null;
	status: EntryStatus;
	score: number;
	duration: number;
	interest: EntryInterest;
	review: string | null;
	// A year, a year and a month, or a full date. See dates.ts.
	added: string | null;
	started: string | null;
	ended: string | null;
	// The runs before the current one, in no order. The other fields hold the current run.
	earlier: Run[];
};

export type DbEntry = EntryInput & { id: number };

export async function initDb() {
	await invoke("init_db");
}

export type BacklogInput = {
	name: string;
	unit: string | null;
	// A name from backlog-icon.svelte. Without it, the first letter is the symbol.
	icon: string | null;
	// Markdown that the review of an entry starts with.
	template: string | null;
};

export type Backlog = BacklogInput & { id: number };

export async function listBacklogs(): Promise<Backlog[]> {
	return invoke<Backlog[]>("list_backlogs");
}

export async function addBacklog(input: BacklogInput): Promise<Backlog> {
	return invoke<Backlog>("add_backlog", { input });
}

export async function updateBacklog(
	id: number,
	input: BacklogInput,
): Promise<Backlog> {
	return invoke<Backlog>("update_backlog", { id, input });
}

export async function reorderBacklogs(ids: number[]): Promise<void> {
	await invoke("reorder_backlogs", { ids });
}

export async function deleteBacklog(id: number): Promise<void> {
	await invoke("delete_backlog", { id });
}

export async function listEntries(backlogId: number): Promise<DbEntry[]> {
	return invoke<DbEntry[]>("list_entries", { backlogId });
}

export async function addEntry(
	backlogId: number,
	input: EntryInput,
): Promise<DbEntry> {
	return invoke<DbEntry>("add_entry", { backlogId, input });
}

// All of them change, or none.
export async function updateEntries(entries: DbEntry[]): Promise<void> {
	await invoke("update_entries", { entries });
}

export async function deleteEntries(ids: number[]): Promise<void> {
	await invoke("delete_entries", { ids });
}

export async function importBacklogs(json: string): Promise<Backlog[]> {
	return invoke<Backlog[]>("import_backlogs", { json });
}

export async function exportBacklogs(): Promise<string> {
	return invoke<string>("export_backlogs");
}
