import { type DbEntry, ENTRY_STATUSES, INTEREST_RANK, isEnded } from "./db";
import { shownStatus } from "./runs";

export type SortKey = Exclude<keyof DbEntry, "id" | "review" | "earlier">;
export type Sort = { key: SortKey; desc: boolean };

function sortValue(entry: DbEntry, key: SortKey): string | number | undefined {
	if (key === "status") return ENTRY_STATUSES.indexOf(shownStatus(entry));
	if (key === "interest")
		return isEnded(entry.status) ? undefined : INTEREST_RANK[entry.interest];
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
			typeof x === "string"
				? x.localeCompare(String(y), undefined, { numeric: true })
				: x - Number(y);
		return desc ? -order : order;
	});
}

// Each click on a header goes to the first direction, the opposite one, then no sort.
export function nextSort(current: Sort | null, key: SortKey): Sort | null {
	const firstDesc = !["title", "status", "interest"].includes(key);
	if (current?.key !== key) return { key, desc: firstDesc };
	return current.desc === firstDesc ? { key, desc: !firstDesc } : null;
}
