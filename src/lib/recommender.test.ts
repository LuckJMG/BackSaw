import { expect, test } from "bun:test";
import { parseRecommender } from "./recommender";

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
