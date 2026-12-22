import { expect, test } from "bun:test";
import { searchTitles } from "./search";

const TITLES = [
	"Ōkami",
	"Marvel's Spider-Man",
	"NieR:Automata",
	"The Legend of Zelda: Tears of the Kingdom",
	"Hades",
	"Hades II",
	"Cien años de soledad",
	"!!!",
];
const find = (query: string) =>
	searchTitles(
		TITLES.map((title) => ({ title })),
		query,
	).map((e) => e.title);

test("ignores accents, case, and symbols", () => {
	expect(find("okami")).toEqual(["Ōkami"]);
	expect(find("ANOS")).toEqual(["Cien años de soledad"]);
	expect(find("nier automata")).toEqual(["NieR:Automata"]);
	expect(find("marvels")).toEqual(["Marvel's Spider-Man"]);
	expect(find("spiderman")).toEqual(["Marvel's Spider-Man"]);
	expect(find("spider man")).toEqual(["Marvel's Spider-Man"]);
});

test("finds the words in any order, also while the user writes them", () => {
	expect(find("kingdom zel")).toEqual([TITLES[3]]);
	expect(find("zelda hades")).toEqual([]);
});

test("accepts one typo in each word", () => {
	for (const query of ["zekda", "zeda", "zellda", "zleda", "zelda kigdom"])
		expect(find(query)).toEqual([TITLES[3]]);
	expect(find("xyz")).toEqual([]);
	expect(find("zxkda")).toEqual([]);
});

test("shows typos only if nothing matches", () => {
	expect(find("hades ii")).toEqual(["Hades II"]);
	expect(find("hadse")).toEqual(["Hades", "Hades II"]);
});

test("a blank search shows everything, and a title of symbols is found", () => {
	expect(find("  ")).toEqual(TITLES);
	expect(find("!!!")).toEqual(["!!!"]);
});
