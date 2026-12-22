import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import {
	countFilters,
	type Filters,
	matchesFilters,
	NO_FILTERS,
} from "./filters";

const entry = (over: Partial<DbEntry>): DbEntry => ({
	id: 1,
	title: "t",
	rating: null,
	status: "pending",
	score: 8,
	duration: 10,
	interest: "high",
	comments: null,
	added: null,
	started: null,
	ended: null,
	...over,
});

const matches = (over: Partial<DbEntry>, filters: Partial<Filters>) =>
	matchesFilters(entry(over), { ...NO_FILTERS, ...filters });

test("no filter matches everything, and each used field counts once", () => {
	expect(matches({}, {})).toBe(true);
	expect(countFilters(NO_FILTERS)).toBe(0);
	expect(
		countFilters({
			...NO_FILTERS,
			status: ["pending", "active"],
			score: { from: 1, to: 9 },
		}),
	).toBe(2);
});

test("lists match any of their values, and fields combine", () => {
	expect(matches({}, { status: ["active", "pending"] })).toBe(true);
	expect(matches({}, { status: ["pending"], interest: ["low"] })).toBe(false);
	expect(matches({}, { rating: [null] })).toBe(true);
	expect(matches({ rating: 7 }, { rating: [null, 6] })).toBe(false);
	expect(matches({ status: "finished" }, { interest: ["high"] })).toBe(false);
});

test("number ranges include their ends", () => {
	expect(matches({}, { duration: { from: 10, to: 10 } })).toBe(true);
	expect(matches({}, { score: { from: 8.1, to: null } })).toBe(false);
});

test("date ranges work with partial dates", () => {
	const ended = (
		value: string | null,
		from: string | null,
		to: string | null,
	) => matches({ ended: value }, { ended: { from, to } });
	expect(ended("2024-03-15", "2024", "2024")).toBe(true);
	expect(ended("2024", "2024-03", null)).toBe(true);
	expect(ended("2024-02", "2024-03", null)).toBe(false);
	expect(ended("2024-12-31", null, "2024-06")).toBe(false);
	expect(ended("2023", "2024", null)).toBe(false);
	expect(ended(null, "2024", null)).toBe(false);
});
