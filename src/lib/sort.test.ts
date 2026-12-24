import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import { nextSort, type Sort, type SortKey, sortEntries } from "./sort";
import { entry } from "./test-entry";

const ids = (entries: DbEntry[], key: SortKey, desc: boolean) =>
	sortEntries(entries, { key, desc }).map((e) => e.id);

test("entries without a value go last in both directions", () => {
	const entries = [
		entry({ id: 1 }),
		entry({ id: 2, status: "active", rating: 1 }),
		entry({ id: 3, status: "active", rating: 7 }),
	];
	expect(ids(entries, "rating", true)).toEqual([3, 2, 1]);
	expect(ids(entries, "rating", false)).toEqual([2, 3, 1]);
});

test("a pending entry sorts without the values that the app hides", () => {
	const run = { status: "finished", started: null, ended: null } as const;
	const old = { rating: 7, started: "2024" } as const;
	const entries = [
		entry({ id: 1, ...old }),
		entry({ id: 2, ...old, earlier: [{ ...run, rating: 7 }] }),
		entry({ id: 3, status: "active", rating: 1, started: "2020" }),
	];
	expect(ids(entries, "rating", true)).toEqual([2, 3, 1]);
	expect(ids(entries, "started", true)).toEqual([3, 1, 2]);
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

test("the first click on Interest puts high first and ended entries last", () => {
	const entries = [
		entry({ id: 1, status: "finished", interest: "high" }),
		entry({ id: 2, interest: "low" }),
		entry({ id: 3, interest: "high" }),
		entry({ id: 4, interest: "neutral" }),
	];
	const first = nextSort(null, "interest");
	expect(first?.desc).toBe(true);
	expect(sortEntries(entries, first).map((e) => e.id)).toEqual([3, 4, 2, 1]);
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
