import { expect, test } from "bun:test";
import { autosave } from "./autosave";

test("a flush saves the last text once", () => {
	const saved: string[] = [];
	const { type, flush } = autosave((text) => saved.push(text));
	flush();
	type("a");
	type("ab");
	flush();
	flush();
	expect(saved).toEqual(["ab"]);
});
