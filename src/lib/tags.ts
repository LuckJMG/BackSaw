import type { DbEntry } from "./db.ts";

// The new name of each tag that the user changed. Null takes the tag away.
export type TagChanges = Record<string, string | null>;

// "Co-op", "coop", and "CO OP" are one tag, but "C" and "C++" are two.
export function tagKey(tag: string): string {
	return tag
		.normalize("NFKD")
		.replace(/[\p{M}\s'’_-]/gu, "")
		.toLowerCase();
}

export function countTags(entries: DbEntry[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const tag of entries.flatMap((e) => e.tags))
		counts.set(tag, (counts.get(tag) ?? 0) + 1);
	return counts;
}

// Each tag once, with the most used one first. A tag exists while an entry has it.
export function tagNames(entries: DbEntry[]): string[] {
	return [...countTags(entries)]
		.toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.map(([tag]) => tag);
}

// The tag that the user means, in the form that it already has.
export function findTag(tags: Iterable<string>, text: string) {
	const key = tagKey(text);
	return [...tags].find((tag) => tagKey(tag) === key);
}

export function searchTags(tags: string[], text: string): string[] {
	const key = tagKey(text);
	return tags.filter((tag) => tagKey(tag).includes(key));
}

// The name of each tag after the changes. A tag with the name of a different one joins it.
export function finalTags(
	tags: string[],
	changes: TagChanges,
): Map<string, string | null> {
	const isChanged = (tag: string) => Object.hasOwn(changes, tag);
	const final = new Map<string, string | null>();
	// The tags that stay go first, because a joined tag takes their form.
	const names = tags.filter((tag) => !isChanged(tag));
	for (const tag of names) final.set(tag, tag);
	for (const tag of tags.filter(isChanged)) {
		const name = changes[tag]?.trim();
		if (!name) {
			final.set(tag, null);
			continue;
		}
		const joined = findTag(names, name);
		if (!joined) names.push(name);
		final.set(tag, joined ?? name);
	}
	return final;
}

// The new tags of each entry that the changes reach, by its id.
export function changeTags(
	entries: DbEntry[],
	changes: TagChanges,
): Map<number, string[]> {
	const final = finalTags(tagNames(entries), changes);
	return new Map(
		entries
			.filter((e) => e.tags.some((tag) => final.get(tag) !== tag))
			.map((e) => [
				e.id,
				[...new Set(e.tags.flatMap((tag) => final.get(tag) ?? []))],
			]),
	);
}

// Puts a tag in all the entries, or takes it away. It leaves out the ones that do not change.
export function toggleTag(
	entries: DbEntry[],
	tag: string,
	on: boolean,
): Map<number, string[]> {
	return new Map(
		entries
			.filter((e) => e.tags.includes(tag) !== on)
			.map((e) => [
				e.id,
				on ? [...e.tags, tag] : e.tags.filter((other) => other !== tag),
			]),
	);
}
