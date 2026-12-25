import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import {
	countFilters,
	type Filters,
	knownChoice,
	matchesFilters,
	NO_FILTERS,
} from "./filters";
import { entry as testEntry } from "./test-entry";

const entry = (over: Partial<DbEntry>) =>
	testEntry({ score: 8, duration: 10, interest: "high", ...over });

const only = <T>(...include: T[]) => ({ include, exclude: [] });
const not = <T>(...exclude: T[]) => ({ include: [], exclude });

const matches = (over: Partial<DbEntry>, filters: Partial<Filters>) =>
	matchesFilters(entry(over), { ...NO_FILTERS, ...filters }, "2026-12-24");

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
	expect(
		matches({ status: "active", rating: 7 }, { rating: only(null, 6) }),
	).toBe(false);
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

test("a pending entry matches without the values that the app hides", () => {
	const old: Partial<DbEntry> = { rating: 7, started: "2024" };
	const run = { status: "finished", ended: null, rating: 7 } as const;
	const replay = { ...old, earlier: [{ ...run, started: "2019" }] };
	const started = (year: string) => ({ started: { from: year, to: year } });
	expect(matches(old, { rating: only(7) })).toBe(false);
	expect(matches(old, { rating: only(null) })).toBe(true);
	expect(matches(old, started("2024"))).toBe(false);
	expect(matches(replay, { rating: only(7) })).toBe(true);
	expect(matches(replay, started("2019"))).toBe(true);
	expect(matches(replay, started("2024"))).toBe(false);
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

test("what the user has filters only the pending entries", () => {
	const future: Partial<DbEntry> = { missing: true, released: "2027-03" };
	expect(matches({}, { possession: only("yes") })).toBe(true);
	expect(matches({ missing: true }, { possession: only("no") })).toBe(true);
	expect(matches(future, { possession: only("no") })).toBe(false);
	expect(matches(future, { possession: only("not-out") })).toBe(true);
	expect(matches({ status: "finished" }, { possession: only("yes") })).toBe(
		false,
	);
	expect(matches({ status: "finished" }, { possession: not("yes") })).toBe(
		true,
	);
});

test("a recommender matches with a link and in any form of the name", () => {
	const over = { recommenders: ["José: https://example.com", "Ana"] };
	expect(matches(over, { recommender: only("jose") })).toBe(true);
	expect(matches(over, { recommender: only("jose", "ana") })).toBe(true);
	expect(matches(over, { recommender: only("jose", "luis") })).toBe(false);
	expect(matches(over, { recommender: not("jose") })).toBe(false);
	expect(matches({}, { recommender: only("jose") })).toBe(false);
	expect(matches({}, { recommender: not("jose") })).toBe(true);
});

test("an entry needs all the included tags and none of the excluded ones", () => {
	const over = { tags: ["RPG", "Short"] };
	expect(matches(over, { tags: only("RPG", "Short") })).toBe(true);
	expect(matches(over, { tags: only("RPG", "Co-op") })).toBe(false);
	expect(matches(over, { tags: not("Co-op", "Short") })).toBe(false);
	expect(matches({}, { tags: not("Short") })).toBe(true);
});

test("a tag that is gone does not filter", () => {
	const choice = { include: ["RPG", "Gone"], exclude: ["Old"] };
	expect(knownChoice(choice, ["RPG"])).toEqual(only("RPG"));
});
