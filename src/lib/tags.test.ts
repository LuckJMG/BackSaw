import { expect, test } from "bun:test";
import { changeTags, finalTags, findTag, tagNames, toggleTag } from "./tags";
import { entry } from "./test-entry";

const ENTRIES = [
	entry({ id: 1, tags: ["RPG", "Co-op"] }),
	entry({ id: 2, tags: ["Rol", "RPG"] }),
	entry({ id: 3, tags: [] }),
];

test("names each tag once, with the most used one first", () => {
	expect(tagNames(ENTRIES)).toEqual(["RPG", "Co-op", "Rol"]);
});

test("finds a tag without its accents, capitals, or hyphens", () => {
	expect(findTag(["Co-op", "C++"], "COOP")).toBe("Co-op");
	expect(findTag(["C++"], "C")).toBeUndefined();
	expect(findTag(["Título corto"], "titulo  corto")).toBe("Título corto");
});

test("a tag with the name of a different one joins it", () => {
	expect(changeTags(ENTRIES, { Rol: " rpg " })).toEqual(
		new Map([[2, ["RPG"]]]),
	);
	// The other tag also has a new name.
	expect(
		finalTags(["RPG", "Rol"], { RPG: "Role-playing", Rol: "role playing" }),
	).toEqual(
		new Map([
			["RPG", "Role-playing"],
			["Rol", "Role-playing"],
		]),
	);
});

test("two tags can swap their names, and one can change only its capitals", () => {
	expect(changeTags([ENTRIES[1]], { Rol: "RPG", RPG: "Rol" })).toEqual(
		new Map([[2, ["RPG", "Rol"]]]),
	);
	expect(changeTags([ENTRIES[1]], { RPG: "rpg" })).toEqual(
		new Map([[2, ["Rol", "rpg"]]]),
	);
});

test("a removed tag leaves its entries, and an old change does nothing", () => {
	expect(changeTags(ENTRIES, { RPG: null, Gone: "New" })).toEqual(
		new Map([
			[1, ["Co-op"]],
			[2, ["Rol"]],
		]),
	);
});

test("a tag for a group changes only the entries that need it", () => {
	expect(toggleTag(ENTRIES, "Co-op", true)).toEqual(
		new Map([
			[2, ["Rol", "RPG", "Co-op"]],
			[3, ["Co-op"]],
		]),
	);
	expect(toggleTag(ENTRIES, "Co-op", false)).toEqual(new Map([[1, ["RPG"]]]));
});
