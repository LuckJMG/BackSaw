import { expect, test } from "bun:test";
import type { DbEntry, Run } from "./db";
import { asEnded, cancelRun, shownStatus, startAgain } from "./runs";

const NOW = "2026-12-22";

const entry = (over: Partial<DbEntry>): DbEntry => ({
	id: 1,
	title: "t",
	rating: null,
	status: "pending",
	score: 8,
	duration: 10,
	interest: "neutral",
	comments: null,
	added: null,
	started: null,
	ended: null,
	earlier: [],
	...over,
});

const run = (over: Partial<Run>): Run => ({
	status: "finished",
	started: null,
	ended: null,
	rating: null,
	...over,
});

test("a new run keeps the old one with its rating", () => {
	const first = entry({
		status: "finished",
		started: "2019",
		ended: "2019-05",
		rating: 5,
	});
	const change = startAgain(first, NOW);
	expect(change).toEqual({
		earlier: [run({ started: "2019", ended: "2019-05", rating: 5 })],
		status: "active",
		started: NOW,
		ended: null,
	});
	expect(cancelRun({ ...first, ...change })).toEqual({
		earlier: [],
		status: "finished",
		started: "2019",
		ended: "2019-05",
	});
});

test("canceling goes back to the last run by date", () => {
	const earlier = [run({ ended: "2024" }), run({ ended: "2013" }), run({})];
	const change = cancelRun(entry({ status: "active", earlier }));
	expect(change?.ended).toBe("2024");
	expect(change?.earlier).toEqual([earlier[1], earlier[2]]);
	expect(cancelRun(entry({ status: "active" }))).toBeNull();
});

test("an ended entry shows its best result, and an open one its own status", () => {
	const earlier = [run({ status: "completed" }), run({})];
	expect(shownStatus(entry({ status: "dropped", earlier }))).toBe("completed");
	expect(shownStatus(entry({ status: "dropped" }))).toBe("dropped");
	expect(shownStatus(entry({ status: "active", earlier }))).toBe("active");
});

test("history keeps an entry that runs again, with its last end date", () => {
	const earlier = [run({ ended: "2024-04" }), run({ ended: "2019" })];
	const shown = asEnded(entry({ status: "active", started: NOW, earlier }));
	expect(shown?.status).toBe("finished");
	expect(shown?.ended).toBe("2024-04");
	expect(asEnded(entry({ status: "active" }))).toBeNull();
});
