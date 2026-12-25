<script lang="ts">
import ChipField from "#lib/components/chip-field.svelte";
import { findTag, searchTags } from "#lib/tags.ts";

type Props = {
	value: string[];
	// Every tag of the backlog.
	options: string[];
	onChange: (value: string[]) => void;
};

let { value, options, onChange }: Props = $props();

// The form of a tag that exists wins over the one that the user typed.
function add(text: string, suggestion = text) {
	const tag = findTag([...value, ...options], suggestion) ?? suggestion.trim();
	return tag && !value.includes(tag) ? [...value, tag] : value;
}
</script>

<ChipField
	label="Tags"
	placeholder="Genre, mood, place…"
	{value}
	suggest={(text) => searchTags(options, text).filter((tag) => !value.includes(tag))}
	isNew={(text) => text.trim() !== "" && !findTag([...value, ...options], text)}
	{add}
	{onChange}
/>
