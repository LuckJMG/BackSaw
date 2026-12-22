import { expect, test } from "bun:test";
import type { Entry } from "./priority";
import { nextSort, type Sort, type SortKey, sortEntries } from "./sort";

const entry = (over: Partial<Entry>): Entry => ({
	id: 1,
	title: "t",
	rating: null,
	status: "pending",
	score: 1,
	duration: 1,
	interest: "neutral",
	comments: null,
	...over,
});

const ids = (entries: Entry[], key: SortKey, desc: boolean) =>
	sortEntries(entries, { key, desc }).map((e) => e.id);

test("entries without a value go last in both directions", () => {
	const entries = [
		entry({ id: 1 }),
		entry({ id: 2, priority: 0 }),
		entry({ id: 3, priority: 100 }),
	];
	expect(ids(entries, "priority", true)).toEqual([3, 2, 1]);
	expect(ids(entries, "priority", false)).toEqual([2, 3, 1]);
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
