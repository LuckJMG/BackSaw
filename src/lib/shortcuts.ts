const IS_MAC = /Mac/.test(navigator.platform);

export const MOD = IS_MAC ? "Cmd" : "Ctrl";
const ALT = IS_MAC ? "Option" : "Alt";

// Settings shows this list. The component of each action handles its keys.
export const SHORTCUTS: [action: string, keys: string][] = [
	["Add an entry", `${MOD}+N`],
	["Search in All", `${MOD}+F`],
	["Up next, History, or All", `${MOD}+1, 2, 3`],
	["Undo the last change", `${MOD}+Z`],
	["Open the entry above or below", "↑ ↓"],
	["Rate the open entry", "1 to 7"],
	["Remove the rating", "0"],
	["Delete the open or selected entries", "Delete"],
	["Close the entry, or clear the selection", "Escape"],
	["Bold or italic in a review", `${MOD}+B, I`],
	["Open a link in a review", `${MOD}+click`],
	["Move a backlog", `${ALT}+↑ ↓`],
];

type Keys = Pick<
	KeyboardEvent,
	"key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey"
>;

// A name such as "Mod+n", "Delete", or "5". Other combinations give null.
export function keyName(e: Keys, isMac = IS_MAC): string | null {
	const [mod, other] = isMac ? [e.metaKey, e.ctrlKey] : [e.ctrlKey, e.metaKey];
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
