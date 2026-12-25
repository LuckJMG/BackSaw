import { type DbEntry, ENTRY_INTERESTS, ENTRY_STATUSES } from "./db";
import { shownInterest, shownRating, shownStarted, shownStatus } from "./runs";

export type SortKey = Exclude<
	keyof DbEntry,
	| "id"
	| "review"
	| "earlier"
	| "after"
	| "released"
	| "repeats"
	| "missing"
	| "recommenders"
	| "rank"
	| "tags"
>;
export type Sort = { key: SortKey; desc: boolean };

// One for all, because `localeCompare` makes a new one for each pair.
const collator = new Intl.Collator(undefined, { numeric: true });

function sortValue(entry: DbEntry, key: SortKey): string | number | undefined {
	if (key === "status") return ENTRY_STATUSES.indexOf(shownStatus(entry));
	if (key === "interest") {
		const interest = shownInterest(entry);
		return interest ? ENTRY_INTERESTS.indexOf(interest) : undefined;
	}
	if (key === "rating") return shownRating(entry) ?? undefined;
	if (key === "started") return shownStarted(entry) ?? undefined;
	return entry[key] ?? undefined;
}

// Entries without a value go last in both directions.
export function sortEntries(entries: DbEntry[], sort: Sort | null): DbEntry[] {
	if (!sort) return entries;
	const { key, desc } = sort;
	return entries.toSorted((a, b) => {
		const x = sortValue(a, key);
		const y = sortValue(b, key);
		if (x === undefined || y === undefined)
			return Number(x === undefined) - Number(y === undefined);
		const order =
			typeof x === "string" ? collator.compare(x, String(y)) : x - Number(y);
		return desc ? -order : order;
	});
}

// Each click on a header goes to the first direction, the opposite one, then no sort.
export function nextSort(current: Sort | null, key: SortKey): Sort | null {
	const firstDesc = !["title", "status"].includes(key);
	if (current?.key !== key) return { key, desc: firstDesc };
	return current.desc === firstDesc ? { key, desc: !firstDesc } : null;
}
