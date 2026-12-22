import {
	type DbEntry,
	type EntryInterest,
	type EntryRating,
	type EntryStatus,
	isEnded,
} from "./db";

type Range<T> = { from: T | null; to: T | null };

// An empty list or an empty range does not filter.
export type Filters = {
	status: EntryStatus[];
	interest: EntryInterest[];
	// Null is an entry without a rating.
	rating: (EntryRating | null)[];
	score: Range<number>;
	duration: Range<number>;
	added: Range<string>;
	started: Range<string>;
	ended: Range<string>;
};

export const NO_FILTERS: Filters = {
	status: [],
	interest: [],
	rating: [],
	score: { from: null, to: null },
	duration: { from: null, to: null },
	added: { from: null, to: null },
	started: { from: null, to: null },
	ended: { from: null, to: null },
};

function isActive(filter: Filters[keyof Filters]): boolean {
	return Array.isArray(filter)
		? filter.length > 0
		: filter.from !== null || filter.to !== null;
}

export function countFilters(filters: Filters): number {
	return Object.values(filters).filter(isActive).length;
}

function numberInRange(value: number, { from, to }: Range<number>): boolean {
	return (from === null || value >= from) && (to === null || value <= to);
}

// Compares only the parts that both dates have, so "2024" contains "2024-03".
function dateInRange(
	value: string | null,
	{ from, to }: Range<string>,
): boolean {
	if (from === null && to === null) return true;
	if (value === null) return false;
	return (
		(from === null ||
			value.slice(0, from.length) >= from.slice(0, value.length)) &&
		(to === null || value.slice(0, to.length) <= to.slice(0, value.length))
	);
}

export function matchesFilters(entry: DbEntry, filters: Filters): boolean {
	const { status, interest, rating } = filters;
	return (
		(status.length === 0 || status.includes(entry.status)) &&
		// The app does not show the interest of an ended entry.
		(interest.length === 0 ||
			(!isEnded(entry.status) && interest.includes(entry.interest))) &&
		(rating.length === 0 || rating.includes(entry.rating)) &&
		numberInRange(entry.score, filters.score) &&
		numberInRange(entry.duration, filters.duration) &&
		dateInRange(entry.added, filters.added) &&
		dateInRange(entry.started, filters.started) &&
		dateInRange(entry.ended, filters.ended)
	);
}
