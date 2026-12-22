import { finishTransitions } from "./motion.ts";

export const THEMES = ["system", "light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

export function loadTheme(): Theme {
	const stored = localStorage.getItem("theme") as Theme;
	return THEMES.includes(stored) ? stored : "system";
}

export function applyTheme(theme: Theme) {
	document.documentElement.dataset.theme = theme;
	localStorage.setItem("theme", theme);
	// The background changes at once, so the buttons must not fade behind it.
	finishTransitions();
}
