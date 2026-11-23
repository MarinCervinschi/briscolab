import {
	type CSSProperties,
	Children,
	type ReactElement,
	type ReactNode,
	isValidElement,
	useEffect,
	useRef,
	useState,
} from "react";

import { createTimer } from "animejs";

import { cn } from "@/lib/cn";
import { reducedMotion } from "@/lib/motion";
import { m } from "@/paraglide/messages";

/** One step of a `Stepper`, written in the article: its title and what happens in it. */
export function Step(_: { title: string; children: ReactNode }) {
	return null;
}

/**
 * A figure explained in steps (DESIGN.md, "Lab figures in steps"): the article writes the steps as `Step`s, and
 * `figure` draws the one being read. Every step's text stays on the page, so the article reads whole without the
 * script. From a tablet up the figure stays on top, in view; on a phone it stands inside the step being read.
 */
export function Stepper({
	children,
	figure,
}: {
	children: ReactNode;
	figure: (step: number) => ReactNode;
}) {
	const steps = Children.toArray(children).filter(isValidElement) as ReactElement<{
		title: string;
		children: ReactNode;
	}>[];
	const [step, setStep] = useState(0);
	const box = useRef<HTMLElement>(null);
	const figureBox = useRef<HTMLDivElement>(null);
	const items = useRef<(HTMLLIElement | null)[]>([]);
	// Where the figure is stuck to the top, what takes the focus below it scrolls clear of its height.
	useEffect(() => {
		const el = figureBox.current;
		if (!el) return;
		const observer = new ResizeObserver(() =>
			box.current?.style.setProperty("--figure-h", `${el.offsetHeight}px`)
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);
	// On a phone the figure moves under the step chosen, so that step is brought to the top of the screen. From a
	// tablet up the step is only kept in sight, under the figure.
	const chosen = useRef(false);
	useEffect(() => {
		if (!chosen.current) return;
		items.current[step]?.scrollIntoView({
			block: matchMedia("(min-width: 48rem)").matches ? "nearest" : "start",
			behavior: reducedMotion() ? "auto" : "smooth",
		});
	}, [step]);
	// At an end the button stays in the tab order, so the focus is not lost when the last step is reached.
	const go = (to: number) => {
		if (to < 0 || to >= steps.length || to === step) return;
		chosen.current = true;
		setStep(to);
	};
	const clear = "scroll-mt-28 md:scroll-mt-[calc(var(--figure-h,0px)+2rem)]";
	const pill =
		"h-11 rounded-full px-4 text-[15px] font-semibold transition-[scale,opacity] aria-disabled:opacity-40 sm:px-5";
	return (
		<section
			ref={box}
			data-spot=""
			className="not-prose panel text-text my-8 flex flex-col gap-1 rounded-[24px] p-3 sm:p-5"
		>
			{/* Its place in the column is --at on a phone, right under the step being read; from a tablet up it is
			    first and stays in view. The buttons are at its top, where they do not move as the figure changes. */}
			<div
				ref={figureBox}
				style={{ "--at": 2 * step + 1 } as CSSProperties}
				className="bg-ground [order:var(--at)] my-2 flex flex-col gap-3 rounded-[18px] p-3 sm:p-5 md:sticky md:top-4 md:z-10 md:[order:-1] md:mt-0 md:mb-3"
			>
				<div className="flex items-center justify-between gap-3">
					<button
						type="button"
						aria-disabled={step === 0}
						onClick={() => go(step - 1)}
						className={cn(pill, "bg-raised", step > 0 && "active:scale-95")}
					>
						{m.steps_back()}
					</button>
					<span aria-live="polite" className="text-text-soft text-sm tabular-nums">
						<span className="sm:hidden">
							{step + 1} / {steps.length}
						</span>
						<span className="max-sm:hidden">
							{m.steps_of({ n: step + 1, total: steps.length })}
						</span>
					</span>
					<button
						type="button"
						aria-disabled={step === steps.length - 1}
						onClick={() => go(step + 1)}
						className={cn(
							pill,
							"bg-text text-ground",
							step < steps.length - 1 && "active:scale-95"
						)}
					>
						{m.steps_next()}
					</button>
				</div>
				{figure(step)}
			</div>
			<ol role="list" className="contents">
				{steps.map((item, i) => (
					<li
						key={i}
						ref={el => {
							items.current[i] = el;
						}}
						style={{ order: 2 * i }}
						onClick={e => {
							// A link followed or a phrase selected inside a step does not choose the step.
							if ((e.target as HTMLElement).closest("a") || getSelection()?.toString())
								return;
							go(i);
						}}
						className={cn(
							"flex cursor-pointer scroll-mt-28 scroll-mb-4 gap-3 rounded-2xl p-3 transition-colors md:scroll-mt-[calc(var(--figure-h,0px)+2rem)]",
							i === step ? "bg-raised" : "text-text-soft hover:bg-raised/50"
						)}
					>
						<span aria-hidden="true" className="pt-0.5 font-mono text-sm">
							{i + 1}
						</span>
						<div className="flex min-w-0 flex-col gap-1">
							<button
								type="button"
								aria-current={i === step ? "step" : undefined}
								className={cn("text-text self-start text-left font-semibold", clear)}
							>
								{item.props.title}
							</button>
							<div className="text-[15px] leading-relaxed [&_a]:scroll-mt-28 [&_a]:underline [&_a]:underline-offset-4 md:[&_a]:scroll-mt-[calc(var(--figure-h,0px)+2rem)]">
								{item.props.children}
							</div>
						</div>
					</li>
				))}
			</ol>
		</section>
	);
}

/**
 * A count from 1 to `total` to play or drag through, for a figure that replays a recording: it plays once when
 * the figure appears, and holds at `total` under reduced motion.
 */
export function useScrub(total: number, seconds: number) {
	const [value, setValue] = useState(total);
	const [playing, setPlaying] = useState(false);
	useEffect(() => {
		if (total === 0) return;
		if (reducedMotion()) setValue(total);
		else setPlaying(true);
	}, [total]);
	useEffect(() => {
		if (!playing) return;
		const timer = createTimer({
			duration: seconds * 1000,
			frameRate: 30,
			onUpdate: self => setValue(Math.max(1, Math.ceil(self.progress * total))),
			onComplete: () => setPlaying(false),
		});
		return () => {
			timer.revert();
		};
	}, [playing, seconds, total]);
	return {
		value: Math.min(value, total),
		playing,
		play: () => setPlaying(true),
		set: (next: number) => {
			setPlaying(false);
			setValue(next);
		},
	};
}

/** The control of a `useScrub`: play again, and a slider over the whole recording. */
export function Scrub({
	scrub,
	total,
	label,
	text,
	valueText = text,
}: {
	scrub: ReturnType<typeof useScrub>;
	total: number;
	/** What the slider counts, for a screen reader. */
	label: string;
	/** The count in words, shown beside it, and under it on a phone. */
	text: string;
	/** What a screen reader hears at each value, when the figure shows more than the count. */
	valueText?: string;
}) {
	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
			<button
				type="button"
				onClick={scrub.play}
				aria-label={m.steps_play()}
				className="bg-raised grid size-11 shrink-0 place-items-center rounded-full transition-[scale] active:scale-95"
			>
				<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
					<path d="M3.5 1.5v11l9-5.5z" fill="currentColor" />
				</svg>
			</button>
			<input
				type="range"
				min={1}
				max={total}
				value={scrub.value}
				aria-label={label}
				aria-valuetext={valueText}
				onChange={e => scrub.set(Number(e.target.value))}
				className="accent-data h-11 min-w-0 flex-1"
			/>
			<span className="text-text-soft shrink-0 text-right text-sm whitespace-nowrap tabular-nums max-sm:w-full sm:w-52">
				{text}
			</span>
		</div>
	);
}
