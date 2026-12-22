export const MOTIONS = ["slow", "normal", "fast", "off"] as const;
export type Motion = (typeof MOTIONS)[number];

// How long an animation takes, compared with its normal time.
const FACTOR: Record<Motion, number> = {
	slow: 2,
	normal: 1,
	fast: 0.5,
	off: 0,
};

let factor = 1;

export function loadMotion(): Motion {
	const stored = MOTIONS.find((m) => m === localStorage.getItem("motion"));
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
	return stored ?? (reduced ? "off" : "normal");
}

export function applyMotion(motion: Motion) {
	factor = FACTOR[motion];
	document.documentElement.style.setProperty("--motion", String(factor));
}

export function saveMotion(motion: Motion) {
	localStorage.setItem("motion", motion);
	applyMotion(motion);
}

// The time for a Svelte transition. CSS uses `--motion` for the same purpose.
export function duration(ms: number): number {
	return ms * factor;
}

// How a message comes from the bottom edge of the window.
export function messageMotion() {
	return { y: 80, opacity: 1, duration: duration(150) };
}

// For a style that must change at once, such as the theme or the first layout.
export function finishTransitions(root = document.documentElement) {
	// The columns of a list start to move only after the browser knows its width.
	root.getBoundingClientRect();
	for (const animation of root.getAnimations({ subtree: true }))
		if (animation instanceof CSSTransition) animation.finish();
}
