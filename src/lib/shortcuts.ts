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
			["Go to Ranking", `${MOD}+3`],
			["Go to All", `${MOD}+4`],
			["Undo the last change", `${MOD}+Z`],
			["Show this list", "?"],
		],
	},
	{
		title: "Sidebar",
		actions: [["Move a backlog", `${ALT}+↑ ${ALT}+↓`]],
	},
	{
		title: "List of entries",
		actions: [
			["Go up or down the list", "↑ ↓"],
			["Go to the first or last row", "Home End"],
			["Go to the buttons of a row", "← →"],
		],
	},
	{
		title: "Ranking",
		actions: [
			["Move an entry", `${ALT}+↑ ${ALT}+↓`],
			["Answer Better or Worse", "↑ ↓"],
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
		title: "Review",
		actions: [
			["Bold", `${MOD}+B`],
			["Italic", `${MOD}+I`],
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
	if (other || e.altKey) return null;
	// The digits need Shift on some keyboards, such as AZERTY.
	if (e.shiftKey && !/^\d$/.test(e.key)) return null;
	if (mod) return `Mod+${e.key.toLowerCase()}`;
	// A Mac laptop has no Delete key, and its key with that name is Backspace.
	return isMac && e.key === "Backspace" ? "Delete" : e.key;
}

// With one of these, a key such as an arrow has a different meaning.
export const hasModifier = (e: KeyboardEvent) =>
	e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;

// The key belongs to the text composition of an input method, such as a Japanese one.
// WebKit can report the last key of a composition only as 229.
export const isComposing = (e: KeyboardEvent) =>
	e.isComposing || e.keyCode === 229;

// An open dialog gets the keys, and the view behind it must not react.
export const isDialogOpen = () =>
	document.querySelector("dialog[open]") !== null;

const TEXT_FIELDS =
	"input:not([type=checkbox], [type=radio]), textarea, [contenteditable=true], [data-popover]";
// These leave a text field, so they also work inside one.
const WORK_IN_FIELDS = ["Mod+n", "Mod+f", "Mod+1", "Mod+2", "Mod+3", "Mod+4"];

// The shortcut that the user pressed, or null if the key belongs to a field or a dialog.
export function shortcut(e: KeyboardEvent): string | null {
	if (e.defaultPrevented || isDialogOpen()) return null;
	const name = keyName(e);
	if (!name || WORK_IN_FIELDS.includes(name)) return name;
	return (e.target as Element).closest?.(TEXT_FIELDS) ? null : name;
}
