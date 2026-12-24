// The widths in px. The entry panel starts at its minimum, because its two columns
// of fields do not fit in less.
export const PANELS = {
	sidebar: { initial: 208, min: 160, max: 400 },
	entry: { initial: 352, min: 352, max: 720 },
} as const;

export type Panel = keyof typeof PANELS;

export function fitWidth(panel: Panel, width: number): number {
	const { min, max } = PANELS[panel];
	return Math.round(Math.min(Math.max(width, min), max));
}

export function parseWidth(panel: Panel, stored: string | null): number {
	const width = Number.parseFloat(stored ?? "");
	return Number.isFinite(width)
		? fitWidth(panel, width)
		: PANELS[panel].initial;
}

export function loadWidth(panel: Panel): number {
	return parseWidth(panel, localStorage.getItem(`${panel}Width`));
}

export function saveWidth(panel: Panel, width: number) {
	localStorage.setItem(`${panel}Width`, String(width));
}

// For the sidebar and for a new width of the entry panel. The expand is in panel-motion.ts.
export const PANEL_MOTION =
	"duration-[calc(200ms*var(--motion))] ease-[cubic-bezier(0.33,1,0.67,1)]";
