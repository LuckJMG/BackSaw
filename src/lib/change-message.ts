import { type DbEntry, type EntryInput, STATUS_LABELS } from "./db";

// The entries before a change, and the field that changed.
export type Change = { previous: DbEntry[]; field: keyof EntryInput };

// The fields whose name in the code is not the one that the user knows.
const FIELD_NAMES: Partial<Record<keyof EntryInput, string>> = {
	earlier: "runs",
	after: "order",
	released: "release date",
	repeats: "release",
	missing: '"I have it"',
	recommender: "recommendation",
	rank: "ranking",
	// The names of the date fields, which the error of an invalid date also shows.
	added: "added date",
	started: "started date",
	ended: "ended date",
};

// What a change did, for its message. `entries` has the changed entries as they are now.
export function changeMessage(
	{ previous, field }: Change,
	entries: DbEntry[],
): string {
	const count = previous.length;
	const name = FIELD_NAMES[field] ?? field;
	const saved = `${name[0].toUpperCase()}${name.slice(1)} saved`;
	const group = count > 1 && field !== "rank" ? ` for ${count} entries` : "";
	if (field !== "status") return saved + group;

	const now = new Map(entries.map((e) => [e.id, e]));
	const entry = count === 1 && now.get(previous[0].id);
	const text = entry
		? `"${entry.title}" is now ${STATUS_LABELS[entry.status]}`
		: saved + group;
	// An entry that did not end has no end date, so the app removes the old one.
	const lostDate = previous.some((e) => e.ended && !now.get(e.id)?.ended);
	if (!lostDate) return text;
	return `${text}, without ${entry ? "its end date" : "their end dates"}`;
}
