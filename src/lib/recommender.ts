// The user writes a name, a link, or both in one text. The name hides the address,
// and a link without a name shows its site.
export function parseRecommender(text: string): {
	name: string;
	address: string | null;
} {
	const written = /(?:https?:\/\/|\bwww\.)\S+/i.exec(text)?.[0];
	if (!written) return { name: text.trim(), address: null };
	const address = /^http/i.test(written) ? written : `https://${written}`;
	if (!URL.canParse(address)) return { name: text.trim(), address: null };
	const name = text
		.replace(written, " ")
		.replace(/\s+/g, " ")
		// What joined the name and the link, as in "Ana: https://example.com".
		.replace(/^[\s:,|–—-]+|[\s:,|–—-]+$/g, "");
	return {
		name: name || new URL(address).hostname.replace(/^www\./, ""),
		address,
	};
}
