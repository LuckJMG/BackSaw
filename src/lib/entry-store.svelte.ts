import type { CloseRequestedEvent } from "@tauri-apps/api/window";
import { datesAfter, today } from "./dates.ts";
import {
	type DbEntry,
	type EntryInput,
	isEnded,
	listEntries,
	updateEntries,
} from "./db.ts";
import { withoutEntries } from "./order.ts";
import { writeQueue } from "./writes.ts";

const UNDO_MS = 8000;
// The longest time that a closed window waits for the last save.
const CLOSE_WAIT_MS = 2000;

// One for all the backlogs, so that a change that did not save survives a visit to a different one.
const queue = writeQueue(updateEntries);

// For an import, which replaces every entry.
export const forgetUnsaved = () => queue.forgetAll();

// The entries of one open backlog. It saves each change and keeps the last one to undo it.
export class EntryStore {
	// Null until the entries load.
	entries = $state.raw<DbEntry[] | null>(null);
	error = $state<{ text: string; canRetry: boolean } | null>(null);
	// Fields that lost their value. It is apart from `error`, which goes away after a save.
	invalid = $state<string | null>(null);
	// The entries before the last change, and the field that changed.
	undo = $state<{ previous: DbEntry[]; field: string } | null>(null);
	closed = false;

	#undoTimer: ReturnType<typeof setTimeout> | undefined;
	#closeWarned = false;

	// A change of an earlier visit goes first, and stays in sight if it fails again.
	async load(backlogId: number) {
		await this.flush();
		const stored = await listEntries(backlogId);
		this.entries = stored.map((e) => queue.unsavedOf(e.id) ?? e);
	}

	save(ids: number[], change: Partial<EntryInput>) {
		// A new or a canceled run changes several fields, and the user sees them as one.
		const field =
			"earlier" in change
				? "earlier"
				: (Object.keys(change)[0] as keyof EntryInput);
		const wanted = new Set(ids);
		const previous = (this.entries ?? []).filter(
			(e) => wanted.has(e.id) && e[field] !== change[field],
		);
		if (previous.length === 0) return;
		// The editor of a review has its own undo, which does not take away the whole text.
		if (field !== "review") {
			// Several changes to one field in a row are one step to undo.
			const key = (list?: DbEntry[]) => list?.map((e) => e.id).join();
			const continues =
				this.undo?.field === field && key(this.undo.previous) === key(previous);
			this.#offerUndo(continues && this.undo ? this.undo : { previous, field });
		}
		this.#write(
			previous.map((e) => {
				const dates =
					change.status &&
					datesAfter(e, change.status, today(), ids.length > 1);
				// The user has what they started.
				const has = change.status &&
					change.status !== "pending" && { missing: false };
				// Nothing new comes out for the user after the end.
				const stops = change.status &&
					isEnded(change.status) && { repeats: "never" as const };
				return { ...e, ...dates, ...has, ...stops, ...change };
			}),
		);
	}

	// Gives each entry its place in the ranking. The ones that are not in the list have none.
	saveRanking(ids: number[]) {
		const ranks = new Map(ids.map((id, i) => [id, i + 1]));
		const rankOf = (e: DbEntry) => ranks.get(e.id) ?? null;
		const previous = (this.entries ?? []).filter((e) => e.rank !== rankOf(e));
		if (previous.length === 0) return;
		this.#offerUndo({ previous, field: "rank" });
		this.#write(previous.map((e) => ({ ...e, rank: rankOf(e) })));
	}

	#offerUndo(undo: { previous: DbEntry[]; field: string }) {
		this.invalid = null;
		this.undo = undo;
		clearTimeout(this.#undoTimer);
		this.#undoTimer = setTimeout(() => (this.undo = null), UNDO_MS);
	}

	revert() {
		if (!this.undo) return;
		// The user can write in a review after the change.
		const reviews = new Map(this.entries?.map((e) => [e.id, e.review]));
		this.#write(
			this.undo.previous.map((e) => ({
				...e,
				review: reviews.get(e.id) ?? null,
			})),
		);
		this.undo = null;
	}

	// Takes away entries that the database does not have any more.
	forget(ids: number[]) {
		const before = new Set(this.entries);
		this.entries = withoutEntries(this.entries ?? [], ids);
		this.undo = null;
		queue.forget(ids);
		// A change that is not saved yet can still go after a deleted entry.
		queue.add(this.entries.filter((e) => !before.has(e)));
		this.flush();
	}

	#write(changed: DbEntry[]) {
		const byId = new Map(changed.map((e) => [e.id, e]));
		this.entries = (this.entries ?? []).map((e) => byId.get(e.id) ?? e);
		queue.add(changed);
		this.flush();
	}

	// Sends every change that is not saved yet. Gives false if one of them failed.
	async flush(problem = "Not saved"): Promise<boolean> {
		// The next failure is a different one, so a close must warn again.
		this.#closeWarned = false;
		const reason = await queue.flush();
		if (reason === null) {
			this.error = null;
			return true;
		}
		// The list keeps the change, so that the user does not lose the text.
		this.error = {
			text: `${problem}: ${reason}`,
			canRetry: true,
		};
		this.undo = null;
		return false;
	}

	async saveBeforeClose(e: CloseRequestedEvent) {
		const warned = this.#closeWarned;
		// A blur saves the field that the user edits.
		(document.activeElement as HTMLElement | null)?.blur();
		const saved = await Promise.race([
			this.flush("Not saved, close again to discard the change"),
			new Promise<boolean>((resolve) =>
				setTimeout(() => resolve(true), CLOSE_WAIT_MS),
			),
		]);
		// The first time, the user sees the error. The second time, the window closes.
		if (saved || warned) return;
		this.#closeWarned = true;
		e.preventDefault();
	}

	// Before the backlog goes away with all its entries.
	discard() {
		queue.forget((this.entries ?? []).map((e) => e.id));
		this.entries = null;
	}

	close() {
		this.closed = true;
		clearTimeout(this.#undoTimer);
		this.flush();
	}
}
