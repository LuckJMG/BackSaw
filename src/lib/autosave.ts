const PAUSE_MS = 800;
// The longest time that the text stays unsaved while the user types with no pause.
const MAX_UNSAVED_MS = 5000;

// Saves a text at each pause, so that a closed window does not lose it.
export function autosave(save: (text: string) => void) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let unsaved: string | null = null;
	let unsavedSince = 0;

	// Saves now what is not saved yet.
	function flush() {
		clearTimeout(timer);
		if (unsaved === null) return;
		const text = unsaved;
		unsaved = null;
		save(text);
	}

	function type(text: string) {
		if (unsaved === null) unsavedSince = Date.now();
		unsaved = text;
		clearTimeout(timer);
		const left = unsavedSince + MAX_UNSAVED_MS - Date.now();
		timer = setTimeout(flush, Math.min(PAUSE_MS, left));
	}

	return { type, flush };
}
