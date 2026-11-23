import { type RefObject, useEffect, useState } from "react";

import { animate, createTimer, stagger } from "animejs";

// The site's scripted motion, on anime.js: parts that rise as they scroll into view, and clocks that play a
// recorded search back. Everything here stands still under reduced motion, and nothing hides content before the
// script runs, so a prerendered page reads without it.

export const EASE_OUT = "outExpo";

export function reducedMotion(): boolean {
	return (
		typeof matchMedia === "function" &&
		matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * Within `root`, each `[data-reveal]` group rises once as it scrolls into view, its `[data-rise]` parts one after
 * the other. A group already on screen when the page loads stays as it is.
 */
export function useReveal(root: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const el = root.current;
		if (!el || reducedMotion()) return;
		const groups = [...el.querySelectorAll<HTMLElement>("[data-reveal]")].filter(
			group => group.getBoundingClientRect().top > innerHeight * 0.9
		);
		const parts = (group: HTMLElement) =>
			group.querySelectorAll<HTMLElement>("[data-rise]");
		for (const group of groups)
			for (const part of parts(group)) {
				part.style.opacity = "0";
				part.style.translate = "0 28px";
			}
		const observer = new IntersectionObserver(
			entries => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					observer.unobserve(entry.target);
					const hidden = parts(entry.target as HTMLElement);
					try {
						animate(hidden, {
							opacity: 1,
							translate: "0 0",
							duration: 900,
							delay: stagger(80),
							ease: EASE_OUT,
						});
					} catch {
						// Whatever stops the animation must not leave the parts hidden.
						for (const part of hidden) {
							part.style.opacity = "";
							part.style.translate = "";
						}
					}
				}
			},
			{ rootMargin: "0px 0px -12% 0px" }
		);
		for (const group of groups) observer.observe(group);
		return () => observer.disconnect();
	}, [root]);
}

/** Whether `ref` is on screen, by at least `threshold` of its height. */
export function useInView(ref: RefObject<HTMLElement | null>, threshold = 0.35) {
	const [inView, setInView] = useState(false);
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const observer = new IntersectionObserver(
			([entry]) => setInView(entry.isIntersecting),
			{ threshold }
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [ref, threshold]);
	return inView;
}

/**
 * A clock from 0 to 1 over `seconds`, for playing a recording back: it runs while `playing`, holds at 1 for
 * `holdSeconds` and starts again. With `loop` false it runs once each time `playing` turns true, and rests at 1:
 * for a recording with no pause button. Under reduced motion it stays at 1, the recording's end.
 */
export function usePlayback(
	playing: boolean,
	seconds: number,
	holdSeconds = 2,
	loop = true
): number {
	const [progress, setProgress] = useState(1);
	useEffect(() => {
		if (!playing || reducedMotion()) return;
		const run = seconds * 1000;
		const timer = createTimer({
			duration: loop ? run + holdSeconds * 1000 : run,
			loop,
			frameRate: 30,
			onUpdate: self => setProgress(Math.min(1, self.iterationCurrentTime / run)),
			onComplete: () => setProgress(1),
		});
		return () => {
			timer.revert();
		};
	}, [playing, seconds, holdSeconds, loop]);
	return progress;
}

/**
 * A clock from 0 to 1 that runs once, over `seconds`, when `ref` first scrolls into view. It reads 1 before the
 * script runs, for an element already on screen, and under reduced motion: the finished picture.
 */
export function usePlayOnce(
	ref: RefObject<HTMLElement | null>,
	seconds: number
): number {
	const [progress, setProgress] = useState(1);
	useEffect(() => {
		const el = ref.current;
		if (!el || reducedMotion() || el.getBoundingClientRect().top < innerHeight * 0.9)
			return;
		setProgress(0);
		let timer: ReturnType<typeof createTimer> | undefined;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				timer = createTimer({
					duration: seconds * 1000,
					frameRate: 30,
					onUpdate: self => setProgress(self.progress),
					onComplete: () => setProgress(1),
				});
			},
			{ threshold: 0.35 }
		);
		observer.observe(el);
		return () => {
			observer.disconnect();
			timer?.revert();
		};
	}, [ref, seconds]);
	return progress;
}

/**
 * The pool of light that follows the pointer over a panel (the `panel` utility with `data-spot`): one listener
 * for the whole page writes the pointer's place into the panel under it.
 */
export function useSpotlight() {
	useEffect(() => {
		if (!matchMedia("(hover: hover)").matches) return;
		const onMove = (event: PointerEvent) => {
			const panel = (event.target as Element | null)?.closest<HTMLElement>(
				"[data-spot]"
			);
			if (!panel) return;
			const box = panel.getBoundingClientRect();
			panel.style.setProperty("--mx", `${event.clientX - box.left}px`);
			panel.style.setProperty("--my", `${event.clientY - box.top}px`);
		};
		document.addEventListener("pointermove", onMove, { passive: true });
		return () => document.removeEventListener("pointermove", onMove);
	}, []);
}

/**
 * How far the pointer is from the middle of `ref`, from -1 to 1 on each axis, written to --px and --py on it:
 * a scene shifts its layers by them. Nothing is written on a touch screen or under reduced motion.
 */
export function useParallax(ref: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const el = ref.current;
		if (!el || reducedMotion() || !matchMedia("(hover: hover)").matches) return;
		const onMove = (event: PointerEvent) => {
			const box = el.getBoundingClientRect();
			const x = ((event.clientX - box.left) / box.width) * 2 - 1;
			const y = ((event.clientY - box.top) / box.height) * 2 - 1;
			el.style.setProperty("--px", Math.max(-1, Math.min(1, x)).toFixed(3));
			el.style.setProperty("--py", Math.max(-1, Math.min(1, y)).toFixed(3));
		};
		window.addEventListener("pointermove", onMove, { passive: true });
		return () => window.removeEventListener("pointermove", onMove);
	}, [ref]);
}
