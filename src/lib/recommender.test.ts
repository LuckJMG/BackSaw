import { expect, test } from "bun:test";
import {
	addRecommender,
	parseRecommender,
	recommenderNames,
	withName,
} from "./recommender";

const VIDEO = "https://www.youtube.com/watch?v=abc123";

test("a name has no link", () => {
	expect(parseRecommender(" Ana ")).toEqual({ name: "Ana", address: null });
});

test("a link without a name shows its site", () => {
	expect(parseRecommender(VIDEO)).toEqual({
		name: "youtube.com",
		address: VIDEO,
	});
	expect(parseRecommender("www.example.com/top")).toEqual({
		name: "example.com",
		address: "https://www.example.com/top",
	});
});

test("a name hides the address, on both sides of it", () => {
	const both = { name: "Dunkey", address: VIDEO };
	expect(parseRecommender(`Dunkey ${VIDEO}`)).toEqual(both);
	expect(parseRecommender(`Dunkey: ${VIDEO}`)).toEqual(both);
	expect(parseRecommender(`${VIDEO} - Dunkey`)).toEqual(both);
});

test("a text that only looks like a link stays as it is", () => {
	expect(parseRecommender("https://[")).toEqual({
		name: "https://[",
		address: null,
	});
});

test("suggests each name once, with the most used one first", () => {
	expect(
		recommenderNames(["Luis", "Ana", "ana", `Aná: ${VIDEO}`, "Ana", VIDEO]),
	).toEqual(["Ana", "Luis"]);
	expect(recommenderNames(["!!!", "???"])).toEqual(["!!!", "???"]);
});

test("a suggested name keeps the link", () => {
	expect(withName("an", "Ana")).toBe("Ana");
	expect(withName(VIDEO, "Dunkey")).toBe(`Dunkey ${VIDEO}`);
	expect(withName(`dun: ${VIDEO}`, "Dunkey")).toBe(`Dunkey ${VIDEO}`);
});

test("each recommender is there once, and a new link joins its name", () => {
	expect(addRecommender(["Ana"], " Luis ")).toEqual(["Ana", "Luis"]);
	expect(addRecommender(["Ana"], "  ")).toEqual(["Ana"]);
	expect(addRecommender([`Ana ${VIDEO}`], "aná")).toEqual([`Ana ${VIDEO}`]);
	expect(addRecommender(["Ana", "Luis"], `ana ${VIDEO}`)).toEqual([
		`Ana ${VIDEO}`,
		"Luis",
	]);
	expect(addRecommender(["Ana https://old.com"], `Ana ${VIDEO}`)).toEqual([
		`Ana ${VIDEO}`,
	]);
	expect(addRecommender([`Ana ${VIDEO}`], VIDEO)).toEqual([`Ana ${VIDEO}`]);
	expect(addRecommender([VIDEO], "https://a.com")).toEqual([
		VIDEO,
		"https://a.com",
	]);
});
