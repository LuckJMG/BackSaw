import { plain } from "./search.ts";

// The name is empty if the text is only a link.
function split(text: string) {
	const written = /(?:https?:\/\/|\bwww\.)\S+/i.exec(text)?.[0];
	const address =
		written && (/^http/i.test(written) ? written : `https://${written}`);
	if (!address || !URL.canParse(address))
		return { name: text.trim(), written: null, address: null };
	const name = text
		.replace(written, " ")
		.replace(/\s+/g, " ")
		// What joined the name and the link, as in "Ana: https://example.com".
		.replace(/^[\s:,|–—-]+|[\s:,|–—-]+$/g, "");
	return { name, written, address };
}

// The user writes a name, a link, or both in one text. The name hides the address,
// and a link without a name shows its site.
export function parseRecommender(text: string): {
	name: string;
	address: string | null;
} {
	const { name, address } = split(text);
	if (name || !address) return { name, address };
	return { name: new URL(address).hostname.replace(/^www\./, ""), address };
}

export const writtenName = (text: string) => split(text).name;

// The link that the user already wrote stays.
export function withName(text: string, name: string): string {
	const { written } = split(text);
	return written ? `${name} ${written}` : name;
}

// Each person or thing is there once. A new link of the same name replaces the one that it had.
export function addRecommender(value: string[], text: string): string[] {
	const added = text.trim();
	if (!added) return value;
	const key = recommenderKey(added);
	const { address } = split(added);
	const i = value.findIndex((other) =>
		key ? recommenderKey(other) === key : split(other).address === address,
	);
	if (i < 0) return [...value, added];
	if (!key || !address) return value;
	return value.with(i, withName(added, writtenName(value[i])));
}

// The variants of a name that differ only in capitals, accents, or symbols have one key.
export function recommenderKey(text: string): string {
	const name = writtenName(text);
	return plain(name) || name;
}

// Each name once, with the most used one first, in the form that the user writes most.
export function recommenderNames(texts: string[]): string[] {
	const people = new Map<string, Map<string, number>>();
	for (const name of texts.map(writtenName)) {
		if (!name) continue;
		const key = recommenderKey(name);
		const forms = people.get(key) ?? new Map<string, number>();
		people.set(key, forms.set(name, (forms.get(name) ?? 0) + 1));
	}
	return [...people.values()]
		.map((forms) => ({
			name: [...forms].toSorted((a, b) => b[1] - a[1])[0][0],
			uses: [...forms.values()].reduce((sum, uses) => sum + uses, 0),
		}))
		.toSorted((a, b) => b.uses - a.uses || a.name.localeCompare(b.name))
		.map(({ name }) => name);
}
