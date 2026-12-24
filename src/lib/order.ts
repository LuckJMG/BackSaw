import type { DbEntry } from "./db";
import { endedRuns } from "./runs";
import { plain } from "./search";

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

// What a change did to the entries after the changed ones, for its message. `previous` has
// the changed entries as they were.
export function orderNews(
	entries: DbEntry[],
	previous: DbEntry[],
): string | null {
	const old = new Map(previous.map((e) => [e.id, e]));
	const before = new Order(entries.map((e) => old.get(e.id) ?? e));
	const now = new Order(entries);
	const cameIn: DbEntry[] = [];
	const wentOut: DbEntry[] = [];
	const stayOut: DbEntry[] = [];
	for (const e of entries) {
		const was = old.get(e.id) ?? e;
		// The user moved this one, so it is no news.
		if (e.status !== "pending" || was.status !== "pending") continue;
		const blocker = now.waitsFor(e);
		const waited = before.waitsFor(was);
		if (waited && !blocker) cameIn.push(e);
		else if (!waited && blocker) wentOut.push(e);
		else if (blocker?.status === "dropped" && waited?.status !== "dropped")
			stayOut.push(e);
	}
	const say = (list: DbEntry[], one: string, many: string) => {
		if (list.length === 0) return [];
		return list.length === 1
			? [`"${list[0].title}" ${one} Up next.`]
			: [`${list.length} entries ${many} Up next.`];
	};
	const news = [
		...say(cameIn, "is now in", "are now in"),
		...say(wentOut, "is now out of", "are now out of"),
		...say(stayOut, "stays out of", "stay out of"),
	];
	return news.join(" ") || null;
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

// A shorter start, such as "The", says nothing about the series.
const MIN_START_LENGTH = 4;
// After every earlier part.
const NO_GAP = Number.MAX_SAFE_INTEGER;

// "t3" is part 3 of "t". A title that ends before its number is part 1.
function partOf(word: string | undefined): { name?: string; part: number } {
	const match = word?.match(/^(\p{L}*)(\d+)$/u);
	if (match) return { name: match[1], part: Number(match[2]) };
	return { part: word === undefined ? 1 : Number.NaN };
}

// How many words two titles share at the start, and how many parts the other one is before.
function likeness(words: string[], other: string[]) {
	let shared = 0;
	while (shared < words.length && words[shared] === other[shared]) shared++;
	const isWhole = shared === words.length || shared === other.length;
	const { length } = words.slice(0, shared).join("");
	if (length === 0 || (length < MIN_START_LENGTH && !isWhole))
		return { shared: 0, gap: NO_GAP };
	const own = partOf(words[shared]);
	const before = partOf(other[shared]);
	const sameName = (own.name ?? before.name) === (before.name ?? own.name);
	const gap = own.part - before.part;
	return { shared, gap: sameName && gap > 0 ? gap : NO_GAP };
}

// The entries of the same series go first, with the part before this one at the top. The others keep their order.
export function likelyFirst<T extends { title: string }>(
	entries: T[],
	title: string,
): T[] {
	const words = plain(title).split(" ");
	return entries
		.map((entry) => ({
			entry,
			...likeness(words, plain(entry.title).split(" ")),
		}))
		.toSorted((a, b) => b.shared - a.shared || a.gap - b.gap)
		.map(({ entry }) => entry);
}
