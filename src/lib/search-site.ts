// The word that the title of an entry replaces in the address of a search site.
const EXAMPLE = /backsaw/gi;

// Sites that show both a score and a duration. A backlog stores the address, not the name.
export const SEARCH_PRESETS = [
	{
		name: "HowLongToBeat",
		media: "Games",
		unit: "h",
		address: "https://howlongtobeat.com/?q=backsaw",
	},
	{
		name: "VNDB",
		media: "Visual novels",
		unit: "h",
		address: "https://vndb.org/v?q=backsaw",
	},
	{
		name: "Letterboxd",
		media: "Movies",
		unit: "min",
		address: "https://letterboxd.com/search/films/backsaw/",
	},
	{
		name: "IMDb",
		media: "Series",
		unit: "ep",
		address: "https://www.imdb.com/find/?q=backsaw&s=tt&ttype=tv",
	},
	{
		name: "MyAnimeList",
		media: "Anime",
		unit: "ep",
		address: "https://myanimelist.net/anime.php?cat=anime&q=backsaw",
	},
	{
		name: "MyAnimeList",
		media: "Manga and light novels",
		unit: "ch",
		address: "https://myanimelist.net/manga.php?cat=manga&q=backsaw",
	},
	{
		name: "Goodreads",
		media: "Books",
		unit: "p",
		address: "https://www.goodreads.com/search?q=backsaw",
	},
] as const;

// The name of the site and the page that searches the title there. An import can bring an
// address that is not valid, and then there is no search.
export function titleSearch(
	site: string | null,
	title: string,
): { host: string; address: string } | null {
	if (!site || !/^https?:\/\//i.test(site) || !URL.canParse(site)) return null;
	if (site.search(EXAMPLE) < 0) return null;
	// Letterboxd rejects an address with an encoded slash.
	const words = encodeURIComponent(title.replace(/[\\/]/g, " ").trim());
	return {
		host: new URL(site).hostname.replace(/^www\./, ""),
		address: site.replace(EXAMPLE, () => words),
	};
}
