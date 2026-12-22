const IS_MAC = /Mac/.test(navigator.platform);

export const MOD = IS_MAC ? "Cmd" : "Ctrl";
const ALT = IS_MAC ? "Option" : "Alt";

// The app shows this list. The component of each action handles its keys.
// A space separates two alternatives.
export const SHORTCUTS: {
	title: string;
	actions: [action: string, keys: string][];
}[] = [
	{
		title: "Anywhere",
		actions: [
			["Add an entry", `${MOD}+N`],
			["Search in All", `${MOD}+F`],
			["Go to Up next", `${MOD}+1`],
			["Go to History", `${MOD}+2`],
			["Go to All", `${MOD}+3`],
			["Undo the last change", `${MOD}+Z`],
			["Show this list", "?"],
		],
	},
	{
		title: "Sidebar",
		actions: [["Move a backlog", `${ALT}+↑ ${ALT}+↓`]],
	},
	{
		title: "Review",
		actions: [
			["Bold", `${MOD}+B`],
			["Italic", `${MOD}+I`],
			["Open a link", `${MOD}+Click`],
		],
	},
	{
		title: "Open entry",
		actions: [
			["Go up or down the list", "↑ ↓"],
			["Rate it", "1 to 7"],
			["Remove the rating", "0"],
			["Delete it", "Delete"],
			["Close it", "Esc"],
		],
	},
	{
		title: "Selection in All",
		actions: [
			["Select a range", "Shift+Click"],
			["Delete the selection", "Delete"],
			["Clear the selection", "Esc"],
		],
	},
];

type Keys = Pick<
	KeyboardEvent,
	"key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey"
>;

// A name such as "Mod+n", "Delete", or "5". Other combinations give null.
export function keyName(e: Keys, isMac = IS_MAC): string | null {
	const [mod, other] = isMac ? [e.metaKey, e.ctrlKey] : [e.ctrlKey, e.metaKey];
	// Most keyboards need Shift for this one.
	if (e.key === "?" && !mod && !other) return "?";
	if (other || e.altKey || e.shiftKey) return null;
	if (mod) return `Mod+${e.key.toLowerCase()}`;
	// A Mac laptop has no Delete key, and its key with that name is Backspace.
	return isMac && e.key === "Backspace" ? "Delete" : e.key;
}

const TEXT_FIELDS =
	"input:not([type=checkbox], [type=radio]), textarea, [contenteditable=true], [data-popover]";
// These leave a text field, so they also work inside one.
const WORK_IN_FIELDS = ["Mod+n", "Mod+f", "Mod+1", "Mod+2", "Mod+3"];

// The shortcut that the user pressed, or null if the key belongs to a field or a dialog.
export function shortcut(e: KeyboardEvent): string | null {
	if (e.defaultPrevented || document.querySelector("dialog[open]")) return null;
	const name = keyName(e);
	if (!name || WORK_IN_FIELDS.includes(name)) return name;
	return (e.target as Element).closest?.(TEXT_FIELDS) ? null : name;
}
