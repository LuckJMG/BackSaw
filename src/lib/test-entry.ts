import type { DbEntry } from "./db";

// An entry for the tests. Each test gives the values that it needs.
export const entry = (over: Partial<DbEntry> = {}): DbEntry => ({
	id: 1,
	title: "t",
	rating: null,
	status: "pending",
	score: 1,
	duration: 1,
	interest: "neutral",
	review: null,
	added: null,
	started: null,
	ended: null,
	earlier: [],
	after: null,
	released: null,
	repeats: "never",
	missing: false,
	recommender: null,
	rank: null,
	tags: [],
	...over,
});
