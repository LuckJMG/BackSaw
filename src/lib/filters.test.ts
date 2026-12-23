import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import {
	countFilters,
	type Filters,
	matchesFilters,
	NO_FILTERS,
} from "./filters";
import { entry as testEntry } from "./test-entry";

const entry = (over: Partial<DbEntry>) =>
	testEntry({ score: 8, duration: 10, interest: "high", ...over });

const only = <T>(...include: T[]) => ({ include, exclude: [] });
const not = <T>(...exclude: T[]) => ({ include: [], exclude });

const matches = (over: Partial<DbEntry>, filters: Partial<Filters>) =>
	matchesFilters(entry(over), { ...NO_FILTERS, ...filters });

test("a date or a status can come from an earlier run", () => {
	const over: Partial<DbEntry> = {
		status: "dropped",
		ended: "2024",
		earlier: [
			{ status: "completed", started: null, ended: "2019", rating: null },
		],
	};
	expect(matches(over, { ended: { from: "2019", to: "2019" } })).toBe(true);
	expect(matches(over, { ended: { from: "2024", to: null } })).toBe(true);
	expect(matches(over, { ended: { from: "2020", to: "2023" } })).toBe(false);
	expect(matches(over, { status: only("completed") })).toBe(true);
	expect(matches(over, { status: only("dropped") })).toBe(false);
});

test("no filter matches everything, and each used field counts once", () => {
	expect(matches({}, {})).toBe(true);
	expect(countFilters(NO_FILTERS)).toBe(0);
	expect(
		countFilters({
			...NO_FILTERS,
			status: only("pending", "active"),
			score: { from: 1, to: 9 },
		}),
	).toBe(2);
});

test("lists match any of their values, and fields combine", () => {
	expect(matches({}, { status: only("active", "pending") })).toBe(true);
	expect(matches({}, { status: only("pending"), interest: only("low") })).toBe(
		false,
	);
	expect(matches({}, { rating: only(null) })).toBe(true);
	expect(matches({ rating: 7 }, { rating: only(null, 6) })).toBe(false);
	expect(matches({ status: "finished" }, { interest: only("high") })).toBe(
		false,
	);
});

test("an excluded value removes only its entries", () => {
	expect(matches({}, { status: not("active") })).toBe(true);
	expect(matches({}, { status: not("active", "pending") })).toBe(false);
	expect(matches({}, { rating: not(null) })).toBe(false);
	expect(matches({ status: "finished" }, { interest: not("high") })).toBe(true);
	expect(countFilters({ ...NO_FILTERS, rating: not(null) })).toBe(1);
});

test("number ranges include their ends", () => {
	expect(matches({}, { duration: { from: 10, to: 10 } })).toBe(true);
	expect(matches({}, { score: { from: 8.1, to: null } })).toBe(false);
	expect(matches({ score: null }, {})).toBe(true);
	expect(matches({ score: null }, { score: { from: null, to: 9 } })).toBe(
		false,
	);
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
