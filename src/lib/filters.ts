import type { DbEntry, EntryInterest, EntryRating, EntryStatus } from "./db";
import { recommenderKey } from "./recommender";
import { futureRelease } from "./release";
import { shownInterest, shownRating, shownStarted, shownStatus } from "./runs";

export type Choice<T> = { include: T[]; exclude: T[] };
type Range<T> = { from: T | null; to: T | null };

export const POSSESSIONS = ["yes", "no", "not-out"] as const;
export type Possession = (typeof POSSESSIONS)[number];

// An empty choice or an empty range does not filter.
export type Filters = {
	status: Choice<EntryStatus>;
	interest: Choice<EntryInterest>;
	possession: Choice<Possession>;
	// Null is an entry without a rating.
	rating: Choice<EntryRating | null>;
	// The keys of the names.
	recommender: Choice<string>;
	tags: Choice<string>;
	score: Range<number>;
	duration: Range<number>;
	added: Range<string>;
	started: Range<string>;
	ended: Range<string>;
};

export const NO_FILTERS: Filters = {
	status: { include: [], exclude: [] },
	interest: { include: [], exclude: [] },
	possession: { include: [], exclude: [] },
	rating: { include: [], exclude: [] },
	recommender: { include: [], exclude: [] },
	tags: { include: [], exclude: [] },
	score: { from: null, to: null },
	duration: { from: null, to: null },
	added: { from: null, to: null },
	started: { from: null, to: null },
	ended: { from: null, to: null },
};

function isActive(filter: Filters[keyof Filters]): boolean {
	return "include" in filter
		? filter.include.length > 0 || filter.exclude.length > 0
		: filter.from !== null || filter.to !== null;
}

export function countFilters(filters: Filters): number {
	return Object.values(filters).filter(isActive).length;
}

function isChosen<T>(value: T, { include, exclude }: Choice<T>): boolean {
	return (
		(include.length === 0 || include.includes(value)) &&
		!exclude.includes(value)
	);
}

// An entry has several tags and recommenders, so each included one must be there.
export function matchesEach(
	names: string[],
	{ include, exclude }: Choice<string>,
): boolean {
	return (
		include.every((name) => names.includes(name)) &&
		!exclude.some((name) => names.includes(name))
	);
}

// Without the tags that are gone, because the user has no option to clear them.
export function knownChoice(
	{ include, exclude }: Choice<string>,
	tags: string[],
): Choice<string> {
	const isKnown = (tag: string) => tags.includes(tag);
	return { include: include.filter(isKnown), exclude: exclude.filter(isKnown) };
}

function numberInRange(
	value: number | null,
	{ from, to }: Range<number>,
): boolean {
	if (from === null && to === null) return true;
	if (value === null) return false;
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

function possessionOf(entry: DbEntry, now: string): Possession {
	if (!entry.missing) return "yes";
	return futureRelease(entry, now) ? "not-out" : "no";
}

export function matchesFilters(
	entry: DbEntry,
	filters: Filters,
	now: string,
): boolean {
	const runs = [
		{ started: shownStarted(entry), ended: entry.ended },
		...entry.earlier,
	];
	return (
		isChosen(shownStatus(entry), filters.status) &&
		isChosen<EntryInterest | null>(shownInterest(entry), filters.interest) &&
		// Only a pending entry can say that the user does not have it.
		(entry.status === "pending"
			? isChosen(possessionOf(entry, now), filters.possession)
			: filters.possession.include.length === 0) &&
		isChosen(shownRating(entry), filters.rating) &&
		matchesEach(entry.recommenders.map(recommenderKey), filters.recommender) &&
		matchesEach(entry.tags, filters.tags) &&
		numberInRange(entry.score, filters.score) &&
		numberInRange(entry.duration, filters.duration) &&
		dateInRange(entry.added, filters.added) &&
		runs.some((run) => dateInRange(run.started, filters.started)) &&
		runs.some((run) => dateInRange(run.ended, filters.ended))
	);
}
