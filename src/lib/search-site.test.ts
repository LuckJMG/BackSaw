import { expect, test } from "bun:test";
import { SEARCH_PRESETS, titleSearch } from "./search-site";

test("the title takes the place of the example", () => {
	expect(
		titleSearch("https://www.a.com/?q=BackSaw&s=1", "Tom & Jerry?"),
	).toEqual({
		host: "a.com",
		address: "https://www.a.com/?q=Tom%20%26%20Jerry%3F&s=1",
	});
	expect(titleSearch("https://a.com/backsaw/", "Face/Off $&")?.address).toBe(
		"https://a.com/Face%20Off%20%24%26/",
	);
});

test("an address that cannot search has no result", () => {
	for (const site of [
		null,
		"https://a.com/?q=hades",
		"a.com/?q=backsaw",
		"javascript:backsaw",
		"https://?q=backsaw",
	])
		expect(titleSearch(site, "Hades")).toBeNull();
});

test("every preset can search", () => {
	for (const { address } of SEARCH_PRESETS)
		expect(titleSearch(address, "Hades")?.address).toContain("Hades");
});
