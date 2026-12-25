<script lang="ts">
import ChipField from "#lib/components/chip-field.svelte";
import { listRecommenders } from "#lib/db.ts";
import {
	addRecommender,
	parseRecommender,
	recommenderKey,
	recommenderNames,
	withName,
	writtenName,
} from "#lib/recommender.ts";
import { searchTitles } from "#lib/search.ts";

type Props = {
	value: string[];
	onChange: (value: string[]) => void;
};

let { value, onChange }: Props = $props();

let names = $state.raw<string[]>([]);

async function load() {
	try {
		names = recommenderNames(await listRecommenders());
	} catch {
		// The field works without suggestions.
		names = [];
	}
}

function suggest(text: string) {
	const typed = writtenName(text);
	const chosen = new Set(value.map(recommenderKey));
	const titles = names
		.filter((name) => name !== typed && !chosen.has(recommenderKey(name)))
		.map((title) => ({ title }));
	return searchTitles(titles, typed).map(({ title }) => title);
}
</script>

<ChipField
	label="Recommended by"
	placeholder="A name, a link, or both"
	{value}
	show={parseRecommender}
	{suggest}
	add={(text, name) => addRecommender(value, name ? withName(text, name) : text)}
	{onChange}
	onfocus={load}
/>
