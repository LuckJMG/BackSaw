import { expect, test } from "bun:test";
import { type Change, changeMessage } from "./change-message";
import { entry } from "./test-entry";

test("a new status names the entry and the end date that it lost", () => {
	const before = entry({ title: "Hades", status: "finished", ended: "2024" });
	const now = entry({ title: "Hades", status: "pending" });
	expect(changeMessage({ previous: [before], field: "status" }, [now])).toBe(
		'"Hades" is now Pending, without its end date',
	);
	expect(changeMessage({ previous: [now], field: "status" }, [before])).toBe(
		'"Hades" is now Finished',
	);
});

test("a new run names the new status, and an edit of the runs does not", () => {
	const before = entry({ title: "Hades", status: "finished", ended: "2024" });
	const now = entry({ title: "Hades", status: "pending" });
	const change: Change = { previous: [before], field: "earlier" };
	expect(changeMessage(change, [now])).toBe('"Hades" is now Pending');
	expect(changeMessage(change, [before])).toBe("Runs saved");
});

test("a group says how many entries changed, but the ranking is one", () => {
	const previous = [entry({ id: 1 }), entry({ id: 2 })];
	const message = (field: Change["field"]) =>
		changeMessage({ previous, field }, previous);
	expect(message("status")).toBe("Status saved for 2 entries");
	expect(message("missing")).toBe('"I have it" saved for 2 entries');
	expect(message("rank")).toBe("Ranking saved");
});

test("a change of one entry does not count it", () => {
	const previous = [entry()];
	expect(changeMessage({ previous, field: "score" }, previous)).toBe(
		"Score saved",
	);
});

test("a group says the tag that it got or lost, but not a new name", () => {
	const change = (before: string[], after: string[]) =>
		changeMessage(
			{
				previous: [1, 2].map((id) => entry({ id, tags: before })),
				field: "tags",
			},
			[1, 2].map((id) => entry({ id, tags: after })),
		);
	expect(change(["RPG"], ["RPG", "Short"])).toBe('"Short" added to 2 entries');
	expect(change(["RPG"], [])).toBe('"RPG" removed from 2 entries');
	expect(change(["Rol"], ["RPG"])).toBe("Tags saved for 2 entries");
});
