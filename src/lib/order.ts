import type { DbEntry } from "./db";
import { endedRuns } from "./runs";

// A dropped entry does not count, because the user did not reach its end.
function isDone(entry: DbEntry): boolean {
	return endedRuns(entry).some((run) => run.status !== "dropped");
}

// The connections between the entries of one backlog.
export class Order {
	#byId: Map<number, DbEntry>;
	#next = new Map<number, DbEntry[]>();

	constructor(entries: DbEntry[]) {
		this.#byId = new Map(entries.map((e) => [e.id, e]));
		for (const e of entries) {
			if (e.after === null) continue;
			this.#next.set(e.after, [...this.nextOf(e.after), e]);
		}
	}

	nextOf(id: number): DbEntry[] {
		return this.#next.get(id) ?? [];
	}

	// The entry that a pending one waits for, or null if the user can start it.
	waitsFor(entry: DbEntry): DbEntry | null {
		if (entry.status !== "pending" || entry.after === null) return null;
		const before = this.#byId.get(entry.after);
		return before && !isDone(before) ? before : null;
	}

	// How many entries wait behind this one, also behind the ones that wait.
	countWaiting(id: number): number {
		return this.nextOf(id)
			.filter((e) => this.waitsFor(e))
			.reduce((sum, e) => sum + 1 + this.countWaiting(e.id), 0);
	}

	// The entries that can go before this one. One that goes after it would make a circle.
	candidates(id: number): DbEntry[] {
		const excluded = new Set([id]);
		// A Set also visits the items that the loop adds.
		for (const each of excluded)
			for (const next of this.nextOf(each)) excluded.add(next.id);
		return [...this.#byId.values()].filter((e) => !excluded.has(e.id));
	}
}

// What a new status of `before` did to the entries after it, for the message of the change.
export function orderNews(entries: DbEntry[], before: DbEntry): string | null {
	const now = entries.find((e) => e.id === before.id);
	if (!now || isDone(before)) return null;
	const next = new Order(entries)
		.nextOf(now.id)
		.filter((e) => e.status === "pending");
	if (next.length === 0) return null;
	const [who, is, stays] =
		next.length === 1
			? [`"${next[0].title}"`, "is", "stays"]
			: [`${next.length} entries`, "are", "stay"];
	if (isDone(now)) return `${who} ${is} now in Up next.`;
	return now.status === "dropped" ? `${who} ${stays} out of Up next.` : null;
}

// The entry after a deleted one follows the one before it, as in `remove_entries` of `db.rs`.
export function withoutEntries(entries: DbEntry[], ids: number[]): DbEntry[] {
	const gone = new Map(
		entries.filter((e) => ids.includes(e.id)).map((e) => [e.id, e.after]),
	);
	return entries
		.filter((e) => !gone.has(e.id))
		.map((e) => {
			let after = e.after;
			while (after !== null && gone.has(after)) after = gone.get(after) ?? null;
			return after === e.after ? e : { ...e, after };
		});
}

// "House T1" gives "House T2". The user corrects the titles without a number at the end.
export function nextTitle(title: string): string {
	return title.replace(/\d+$/, (n) =>
		String(Number(n) + 1).padStart(n.length, "0"),
	);
}
