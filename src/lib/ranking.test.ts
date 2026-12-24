import { expect, test } from "bun:test";
import {
	moveInRanking,
	Placement,
	questionsLeft,
	rankedIds,
	splitByRank,
} from "./ranking";
import { entry } from "./test-entry";

const NEW = 99;

// Answers every question as a user for whom `NEW` belongs at `position`.
function place(size: number, position: number) {
	const ranking = Array.from({ length: size }, (_, i) => i);
	const placement = new Placement([NEW], new Set([...ranking, NEW]));
	let step = placement.start(ranking);
	const most = questionsLeft(step);
	let questions = 0;
	while (!placement.isFinished(step)) {
		const [current, other] = placement.question(step);
		expect(current).toBe(NEW);
		step = placement.answer(step, position <= other);
		questions++;
	}
	return { ranking: step.ranking, questions, most };
}

test("the answers lead to every position, with few questions", () => {
	for (let size = 0; size <= 20; size++)
		for (let position = 0; position <= size; position++) {
			const { ranking, questions, most } = place(size, position);
			expect(ranking.indexOf(NEW)).toBe(position);
			expect(ranking.filter((id) => id !== NEW)).toEqual(
				Array.from({ length: size }, (_, i) => i),
			);
			expect(questions).toBeLessThanOrEqual(most);
		}
	expect(place(7, 2).most).toBe(3);
	expect(place(100, 0).most).toBe(7);
});

test("a queue goes on with the next entry, and the first one needs no question", () => {
	const placement = new Placement([1, 2], new Set([1, 2]));
	const step = placement.start([]);
	expect(step.ranking).toEqual([1]);
	expect(placement.question(step)).toEqual([2, 1]);
	expect(placement.answer(step, true)).toMatchObject({
		ranking: [2, 1],
		done: 2,
	});
});

test("an entry that already has a place is not compared with itself", () => {
	const placement = new Placement([2], new Set([1, 2, 3]));
	const step = placement.start([1, 2, 3]);
	expect(placement.question(step)).toEqual([2, 3]);
	expect(placement.answer(step, false).ranking).toEqual([1, 3, 2]);
});

test("a hidden entry keeps its place and is not in the questions", () => {
	const shown = new Set([1, 3, 4]);
	expect(moveInRanking([1, 2, 3], shown, 4, 1)).toEqual([1, 2, 4, 3]);
	expect(moveInRanking([1, 2, 3], shown, 1, 1)).toEqual([2, 3, 1]);
	const placement = new Placement([4], shown);
	expect(placement.question(placement.start([1, 2, 3]))).toEqual([4, 3]);
});

test("the ranking shows only entries that ended once", () => {
	const run = { status: "finished", started: null, ended: null, rating: null };
	const entries = [
		entry({ id: 1, status: "dropped", rank: 3 }),
		entry({ id: 2, status: "pending", rank: 1 }),
		entry({ id: 3, status: "active", rank: 2, earlier: [run as never] }),
		entry({ id: 4, status: "finished" }),
		entry({ id: 5, status: "pending" }),
	];
	const { placed, unplaced } = splitByRank(entries);
	expect(placed.map((e) => e.id)).toEqual([3, 1]);
	expect(unplaced.map((e) => e.id)).toEqual([4]);
	expect(rankedIds(entries)).toEqual([2, 3, 1]);
});

test("the last entry that ended or came to the backlog is the first one to place", () => {
	const ended = (id: number, added: string, ended: string | null) =>
		entry({ id, status: "finished", added, ended });
	const { unplaced } = splitByRank([
		ended(1, "2024-01-01", "2026-12-20"),
		ended(2, "2025-01-01", null),
		ended(3, "2026-12-24", "2019"),
		ended(4, "2026-12-24", null),
	]);
	expect(unplaced.map((e) => e.id)).toEqual([4, 3, 1, 2]);
});
