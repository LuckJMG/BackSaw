import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import { nextSort, type Sort, type SortKey, sortEntries } from "./sort";

const entry = (over: Partial<DbEntry>): DbEntry => ({
	id: 1,
	title: "t",
	rating: null,
	status: "pending",
	score: 1,
	duration: 1,
	interest: "neutral",
	comments: null,
	added: null,
	started: null,
	ended: null,
	earlier: [],
	...over,
});

const ids = (entries: DbEntry[], key: SortKey, desc: boolean) =>
	sortEntries(entries, { key, desc }).map((e) => e.id);

test("entries without a value go last in both directions", () => {
	const entries = [
		entry({ id: 1 }),
		entry({ id: 2, rating: 1 }),
		entry({ id: 3, rating: 7 }),
	];
	expect(ids(entries, "rating", true)).toEqual([3, 2, 1]);
	expect(ids(entries, "rating", false)).toEqual([2, 3, 1]);
});

test("a date with a month goes before its year alone, from new to old", () => {
	const entries = [
		entry({ id: 1, ended: "2024" }),
		entry({ id: 2, ended: null }),
		entry({ id: 3, ended: "2024-03-15" }),
		entry({ id: 4, ended: "2025-01" }),
		entry({ id: 5, ended: "2024-03" }),
	];
	expect(ids(entries, "ended", true)).toEqual([4, 3, 5, 1, 2]);
});

test("status sorts by rank and titles sort numbers by value", () => {
	const entries = [
		entry({ id: 1, status: "completed", title: "Part 10" }),
		entry({ id: 2, status: "pending", title: "part 2" }),
		entry({ id: 3, status: "active", title: "Alpha" }),
	];
	expect(ids(entries, "status", false)).toEqual([2, 3, 1]);
	expect(ids(entries, "title", false)).toEqual([3, 2, 1]);
});

test("a header cycles through both directions and no sort", () => {
	const cycle = (key: SortKey) => {
		const steps: (Sort | null)[] = [nextSort(null, key)];
		steps.push(nextSort(steps[0], key));
		steps.push(nextSort(steps[1], key));
		return steps.map((s) => s?.desc);
	};
	expect(cycle("score")).toEqual([true, false, undefined]);
	expect(cycle("title")).toEqual([false, true, undefined]);
});
