// The same text as `unexpected` in `db.rs`.
const UNEXPECTED =
	"Something unexpected happened. Try again. If it does not work, close BackSaw and open it again.";

// For an error that BackSaw did not write. The console keeps the technical text.
export function unexpected(e: unknown): string {
	console.error(e);
	return UNEXPECTED;
}

// The app throws its own texts for the user as strings. Anything else is a defect.
export const errorText = (e: unknown): string =>
	typeof e === "string" ? e : unexpected(e);

// The commands of `db.rs` fail with an object that has a text for the user.
// Tauri fails with a plain string, which is technical.
export function commandError(e: unknown): string {
	const text = (e as { text?: unknown } | null)?.text;
	return typeof text === "string" ? text : unexpected(e);
}
