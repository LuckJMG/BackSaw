import { expect, test } from "bun:test";
import { writeQueue } from "./writes";

type Item = { id: number; text: string };

function setup() {
	const stored = new Map<number, string>();
	const state = { broken: false };
	const queue = writeQueue<Item>(async (items) => {
		if (state.broken || items.some((i) => i.text === "invalid")) throw "full";
		for (const { id, text } of items) stored.set(id, text);
	});
	return { stored, state, queue };
}

test("an item stays available until a write works or it is forgotten", async () => {
	const { state, queue } = setup();
	state.broken = true;
	queue.add([
		{ id: 1, text: "a" },
		{ id: 2, text: "b" },
	]);
	await queue.flush();
	expect(queue.unsavedOf(1)).toEqual({ id: 1, text: "a" });
	queue.forget([1]);
	expect(queue.unsavedOf(1)).toBeUndefined();
	state.broken = false;
	await queue.flush();
	expect(queue.unsavedOf(2)).toBeUndefined();
});

test("a later write also sends the latest version of what failed", async () => {
	const { stored, state, queue } = setup();
	state.broken = true;
	queue.add([{ id: 1, text: "old" }]);
	const first = queue.flush();
	queue.add([{ id: 1, text: "new" }]);
	expect(await first).toBe("full");
	state.broken = false;
	queue.add([{ id: 2, text: "other" }]);
	expect(await queue.flush()).toBeNull();
	expect([...stored]).toEqual([
		[1, "new"],
		[2, "other"],
	]);
});

test("a version that arrives during a write is not lost", async () => {
	const { stored, queue } = setup();
	queue.add([{ id: 1, text: "old" }]);
	const first = queue.flush();
	await Promise.resolve();
	queue.add([{ id: 1, text: "new" }]);
	await first;
	await queue.flush();
	expect(stored.get(1)).toBe("new");
});

test("an invalid item does not block the others, and a deleted one leaves", async () => {
	const { stored, queue } = setup();
	queue.add([
		{ id: 1, text: "invalid" },
		{ id: 2, text: "fine" },
	]);
	expect(await queue.flush()).toBe("full");
	expect(stored.get(2)).toBe("fine");
	queue.forget([1]);
	expect(await queue.flush()).toBeNull();
});
