import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import { byPriority } from "./priority";

const entry = (over: Partial<DbEntry>): DbEntry => ({
	id: 1,
	title: "t",
	rating: null,
	status: "pending",
	score: 10,
	duration: 10,
	interest: "neutral",
	comments: null,
	added: null,
	started: null,
	ended: null,
	earlier: [],
	...over,
});

test("the best score per unit of duration goes first", () => {
	const out = byPriority([
		entry({ id: 1, score: 10, duration: 10 }),
		entry({ id: 2, score: 9, duration: 3 }),
		entry({ id: 3, score: 10, duration: 5 }),
	]);
	expect(out.map((e) => e.id)).toEqual([2, 3, 1]);
});

test("interest changes the order", () => {
	const out = byPriority([
		entry({ id: 1, interest: "low" }),
		entry({ id: 2, interest: "neutral" }),
		entry({ id: 3, interest: "high" }),
	]);
	expect(out.map((e) => e.id)).toEqual([3, 2, 1]);
});
