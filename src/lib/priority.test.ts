import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import { prioritize } from "./priority";

const entry = (over: Partial<DbEntry>): DbEntry => ({
	id: 1,
	title: "t",
	rating: null,
	status: "active",
	score: 10,
	duration: 10,
	interest: "neutral",
	comments: null,
	...over,
});

test("normalizes active rows to 0-100 and ignores inactive rows", () => {
	const out = prioritize([
		entry({ id: 1, score: 10, duration: 10 }),
		entry({ id: 2, score: 30, duration: 10 }),
		entry({ id: 3, score: 20, duration: 10 }),
		entry({ id: 4, status: "finished", score: 1000, duration: 1 }),
		entry({ id: 5, status: "dropped", score: 1000, duration: 1 }),
		entry({ id: 6, status: "completed", score: 1000, duration: 1 }),
	]);
	expect(out.map((e) => e.priority)).toEqual([
		0,
		100,
		50,
		undefined,
		undefined,
		undefined,
	]);
});

test("gives 100 when all active scores are equal", () => {
	const out = prioritize([entry({ id: 1 }), entry({ id: 2 })]);
	expect(out.map((e) => e.priority)).toEqual([100, 100]);
});

test("interest multiplier changes the order", () => {
	const [high, neutral, low] = prioritize([
		entry({ interest: "high" }),
		entry({ interest: "neutral" }),
		entry({ interest: "low" }),
	]);
	expect(high.priority).toBe(100);
	expect(neutral.priority).toBe(50);
	expect(low.priority).toBe(0);
});
