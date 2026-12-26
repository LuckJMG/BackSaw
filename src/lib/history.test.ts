import { expect, test } from "bun:test";
import type { Run } from "./db";
import { historyYears, yearSummary } from "./history";
import { entry } from "./test-entry";

const run = (over: Partial<Run>): Run => ({
	status: "finished",
	started: null,
	ended: null,
	rating: null,
	...over,
});

const titles = (entries: Parameters<typeof historyYears>[0]) =>
	historyYears(entries).map(({ year, rows }) => [
		year,
		...rows.map((row) => row.entry.title),
	]);

test("the last year goes first, and the entries without a date go last", () => {
	const ended = (id: number, date: string | null) =>
		entry({ id, title: `${id}`, status: "finished", ended: date });
	expect(
		titles([
			ended(1, null),
			ended(2, "2024"),
			ended(3, "2025-03"),
			ended(4, "2024-05-01"),
			ended(5, null),
			entry({ id: 6 }),
		]),
	).toEqual([
		["2025", "3"],
		["2024", "4", "2"],
		[null, "5", "1"],
	]);
});

test("a replay is in each year, with the values of that year", () => {
	const years = historyYears([
		entry({
			status: "dropped",
			ended: "2026-02",
			rating: 3,
			review: "Now",
			earlier: [
				run({ rating: 5 }),
				run({ status: "completed", ended: "2024-01", rating: 6 }),
				run({ status: "dropped", ended: "2024-08", rating: 7 }),
			],
		}),
	]);
	expect(
		years.map(({ year, rows: [{ entry: e, runs }] }) => [
			year,
			e.status,
			e.ended,
			e.rating,
			e.review,
			runs,
		]),
	).toEqual([
		["2026", "dropped", "2026-02", 3, "Now", [3]],
		["2024", "completed", "2024-08", 7, null, [1, 2]],
		[null, "finished", null, 5, null, [0]],
	]);
	expect(new Set(years.map((year) => year.rows[0].key)).size).toBe(3);
	expect(years.map(yearSummary)).toEqual([
		"1 entry, 1 dropped",
		"1 entry",
		"1 entry",
	]);
});

test("an active replay stays in the years before it", () => {
	const active = entry({ status: "active", earlier: [run({ ended: "2020" })] });
	expect(titles([active])).toEqual([["2020", "t"]]);
});
