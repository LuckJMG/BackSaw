// Lowercase words without accents or symbols: "Ōkami: The Game" is "okami the game".
export function plain(text: string): string {
	return text
		.normalize("NFKD")
		.replace(/[\p{M}'’]/gu, "")
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim()
		.toLowerCase();
}

// If the title word starts with the typed word, after one letter that is wrong, missing, extra, or swapped.
function hasOneTypo(typed: string, word: string): boolean {
	let i = 0;
	while (i < typed.length && typed[i] === word[i]) i++;
	const rest = (from: number, typedFrom: number) =>
		word.slice(from).startsWith(typed.slice(typedFrom));
	return (
		rest(i + 1, i + 1) ||
		rest(i + 1, i) ||
		rest(i, i + 1) ||
		(typed[i] === word[i + 1] && typed[i + 1] === word[i] && rest(i + 2, i + 2))
	);
}

// A shorter word with a typo is similar to too many words.
const MIN_TYPO_LENGTH = 4;

// Every typed word must be in the title, in any order. Typos count only if nothing else matches.
export function searchTitles<T extends { title: string }>(
	entries: T[],
	query: string,
): T[] {
	const typed = plain(query);
	if (!typed) {
		// A title can have only symbols, such as "!!!".
		return entries.filter((e) => e.title.includes(query.trim()));
	}
	const words = typed.split(" ");
	const joined = typed.replaceAll(" ", "");
	const titles = entries.map((entry) => ({ entry, title: plain(entry.title) }));
	const exact = titles.filter(
		({ title }) =>
			words.every((word) => title.includes(word)) ||
			// "spiderman" and "Spider-Man" are the same name.
			title.replaceAll(" ", "").includes(joined),
	);
	const found =
		exact.length > 0
			? exact
			: titles.filter(({ title }) =>
					words.every(
						(word) =>
							title.includes(word) ||
							(word.length >= MIN_TYPO_LENGTH &&
								title.split(" ").some((w) => hasOneTypo(word, w))),
					),
				);
	return found.map(({ entry }) => entry);
}
