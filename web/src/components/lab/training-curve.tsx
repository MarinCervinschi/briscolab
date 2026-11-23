import { useId, useState } from "react";

import { count, pct } from "@/components/lab/charts";
import { cn } from "@/lib/cn";
import { fullEvals, training } from "@/lib/lab/training";
import { m } from "@/paraglide/messages";

// The plot's range: the scores run from about 18% to 77%.
const LOW = 0.1;
const HIGH = 0.85;
const TICKS = [0.25, 0.5, 0.75];
const MINUTES = [0, 60, 120, 180, 240];

const last = training.evals.at(-1)!;
/** Where an update falls along the plot, 0 to 1. Updates take about the same time each, so this is time. */
const x = (update: number) => update / last.update;
const y = (score: number) => 1 - (score - LOW) / (HIGH - LOW);
const path = (points: { update: number; score: number }[]) =>
	points
		.map(
			(p, i) =>
				`${i ? "L" : "M"}${(x(p.update) * 100).toFixed(2)} ${(y(p.score) * 100).toFixed(2)}`
		)
		.join("");

const HARD = path(training.evals.map(e => ({ update: e.update, score: e.hard })));
const PIMC = path(fullEvals.map(e => ({ update: e.update, score: e.pimc })));

/**
 * The champion network's score while it trained: against Hard as a dashed grey line, against PIMC in blue, the 50%
 * of a tie in orange. `reveal` draws the run only up to that share of it, for playing it back. The plot is a
 * slider over the evaluations: a pointer, a finger or the arrow keys read any of them.
 */
export function TrainingCurve({
	reveal = 1,
	className,
}: {
	reveal?: number;
	className?: string;
}) {
	const [hovered, setHovered] = useState<number | null>(null);
	const summary = useId();
	// The latest evaluation drawn, and the one being read.
	const drawn = fullEvals.findLast(e => x(e.update) <= reveal) ?? fullEvals[0];
	const read = hovered === null ? null : fullEvals[hovered];
	const shown = read ?? drawn;
	const nearest = (clientX: number, el: HTMLElement) => {
		const box = el.getBoundingClientRect();
		const at = (clientX - box.left) / box.width;
		let best = 0;
		fullEvals.forEach((e, i) => {
			if (Math.abs(x(e.update) - at) < Math.abs(x(fullEvals[best].update) - at))
				best = i;
		});
		return best;
	};
	const first = fullEvals[0];
	const end = fullEvals.at(-1)!;
	return (
		<figure className={cn("flex flex-col gap-4", className)}>
			<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
				<ul className="flex gap-5">
					<li className="flex items-center gap-2">
						{/* Dashed as its line: the two are told apart without their colours. */}
						<span className="border-text-soft w-5 border-t-2 border-dashed" />
						{m.curve_hard()}
					</li>
					<li className="flex items-center gap-2">
						<span className="bg-data h-0.5 w-5 rounded-full" />
						{m.curve_pimc()}
					</li>
				</ul>
				<span aria-hidden="true" className="text-text-soft tabular-nums">
					{m.curve_minutes({ minutes: shown.minutes })} ·{" "}
					{m.curve_games({ games: count(shown.games) })}
				</span>
			</div>
			<div className="grid grid-cols-[2.75rem_minmax(0,1fr)_3.5rem] grid-rows-[auto_1.75rem]">
				<div className="text-text-soft relative font-mono text-xs">
					{TICKS.map(tick => (
						<span
							key={tick}
							className="absolute right-2 -translate-y-1/2"
							style={{ top: `${y(tick) * 100}%` }}
						>
							{tick * 100}%
						</span>
					))}
				</div>
				<div
					role="slider"
					tabIndex={0}
					aria-label={m.curve_slider()}
					aria-describedby={summary}
					aria-valuemin={0}
					aria-valuemax={fullEvals.length - 1}
					aria-valuenow={fullEvals.indexOf(shown)}
					aria-valuetext={m.curve_value({
						minutes: shown.minutes,
						games: count(shown.games),
						hard: pct(shown.hard),
						pimc: pct(shown.pimc),
					})}
					onPointerDown={e => setHovered(nearest(e.clientX, e.currentTarget))}
					onPointerMove={e => setHovered(nearest(e.clientX, e.currentTarget))}
					// A finger that lifts leaves its reading on the plot; a mouse that leaves takes it away.
					onPointerLeave={e => e.pointerType === "mouse" && setHovered(null)}
					onBlur={() => setHovered(null)}
					onKeyDown={e => {
						const from = hovered ?? fullEvals.indexOf(drawn);
						const to =
							e.key === "ArrowRight" || e.key === "ArrowUp"
								? from + 1
								: e.key === "ArrowLeft" || e.key === "ArrowDown"
									? from - 1
									: e.key === "Home"
										? 0
										: e.key === "End"
											? fullEvals.length - 1
											: null;
						if (to === null) return;
						e.preventDefault();
						setHovered(Math.min(fullEvals.length - 1, Math.max(0, to)));
					}}
					className="relative aspect-[4/3] touch-pan-y rounded-md sm:aspect-[16/9]"
				>
					<span id={summary} className="sr-only">
						{m.curve_label({
							deals: count(training.config.eval_deals),
							// The line against Hard starts before the first evaluation that also met PIMC.
							hardStart: pct(training.evals[0].hard),
							hardEnd: pct(end.hard),
							pimcStart: pct(first.pimc),
							pimcEnd: pct(end.pimc),
						})}
					</span>
					{TICKS.map(tick => (
						<span
							key={tick}
							className={cn(
								"absolute inset-x-0 h-px",
								tick === 0.5 ? "bg-signal" : "bg-fd-border"
							)}
							style={{ top: `${y(tick) * 100}%` }}
						/>
					))}
					<svg
						viewBox="0 0 100 100"
						preserveAspectRatio="none"
						aria-hidden="true"
						className="absolute inset-0 h-full w-full overflow-visible"
						style={{ clipPath: `inset(-8px ${(1 - reveal) * 100}% -8px -8px)` }}
					>
						{[
							{ d: HARD, colour: "var(--color-text-soft)", dash: "5 4" },
							{ d: PIMC, colour: "var(--color-data)", dash: undefined },
						].map(line => (
							<path
								key={line.colour}
								d={line.d}
								fill="none"
								stroke={line.colour}
								strokeDasharray={line.dash}
								strokeWidth={2}
								strokeLinejoin="round"
								strokeLinecap="round"
								vectorEffect="non-scaling-stroke"
							/>
						))}
					</svg>
					{read && (
						<span
							className="bg-text-faint absolute inset-y-0 w-px"
							style={{ left: `${x(read.update) * 100}%` }}
						/>
					)}
					{[
						{ score: shown.hard, colour: "bg-text-soft" },
						{ score: shown.pimc, colour: "bg-data" },
					].map(dot => (
						<span
							key={dot.colour}
							className={cn(
								"ring-surface absolute size-2.5 -translate-1/2 rounded-full ring-2",
								dot.colour
							)}
							style={{
								left: `${x(shown.update) * 100}%`,
								top: `${y(dot.score) * 100}%`,
							}}
						/>
					))}
				</div>
				{/* Each line's value where it stands, read or drawn. */}
				<div aria-hidden="true" className="relative font-mono text-sm tabular-nums">
					{[shown.hard, shown.pimc].map((score, i) => (
						<span
							key={i}
							className="absolute left-2 -translate-y-1/2 whitespace-nowrap"
							style={{ top: `${y(score) * 100}%` }}
						>
							{pct(score)}
						</span>
					))}
				</div>
				<div />
				<div className="text-text-soft relative font-mono text-xs">
					{MINUTES.map(minutes => {
						const at = training.evals.find(e => e.minutes >= minutes)!;
						return (
							<span
								key={minutes}
								className={cn(
									"absolute top-2 -translate-x-1/2 first:translate-x-0",
									// A phone has room for every other tick.
									minutes % 120 !== 0 && "max-sm:hidden"
								)}
								style={{ left: `${minutes === 0 ? 0 : x(at.update) * 100}%` }}
							>
								{minutes}
							</span>
						);
					})}
					<span className="absolute top-2 right-0">
						<span className="sm:hidden">{last.minutes}</span>
						<span className="max-sm:hidden">
							{m.curve_minutes({ minutes: last.minutes })}
						</span>
					</span>
				</div>
			</div>
		</figure>
	);
}
