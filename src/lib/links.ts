import { openUrl } from "@tauri-apps/plugin-opener";

// Opens a page in the browser. Returns the text of the error, or null.
export async function openLink(address: string): Promise<string | null> {
	try {
		await openUrl(address);
		return null;
	} catch (e) {
		console.error(e);
		return "The link did not open, make sure that its address is correct.";
	}
}
