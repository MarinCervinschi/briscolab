import type { Card, Reasoning } from "@/engine/types";
import { cardName } from "@/lib/cards";
import { cn } from "@/lib/cn";
import {
	bestSampled,
	forecast,
	mostLikely,
	mostVisited,
	progress,
	ruleSentence,
} from "@/lib/game/reasoning";
import { count } from "@/lib/numbers";
import { m } from "@/paraglide/messages";

import { CardFace } from "./card";
import { NetworkView } from "./network-view";

/**
 * What the bot is thinking or thought (DESIGN.md, "The bot's reasoning"). The parts that show the bot's own
 * cards are blurred unless `revealed`; `onToggle` shows and hides them.
 */
export function ReasoningView({
	reasoning,
	revealed,
	onToggle,
	opponent,
}: {
	reasoning: Reasoning | null;
	revealed: boolean;
	/** Absent where the cards are always shown, as in the replay. */
	onToggle?: () => void;
	/** Whose cards the bot imagines, when it is not the person watching: another bot. */
	opponent?: string;
}) {
	if (!reasoning) return <p className="text-text-soft">{m.reasoning_none()}</p>;
	if (reasoning.kind === "random")
		return <p className="text-text-soft">{m.reasoning_random()}</p>;
	if (reasoning.kind === "rule")
		return <p className="text-lg leading-snug">{ruleSentence(reasoning)}</p>;

	const expected = forecast(reasoning);
	const { rows, pick } = cardRows(reasoning);
	// The deals a search imagined, with the points each gave: PIMC's are read on the card it prefers.
	const hypotheses =
		reasoning.kind === "search"
			? reasoning.hypotheses
			: reasoning.kind === "sampling"
				? reasoning.samples.map(sample => ({
						iteration: sample.deal,
						hand: sample.hand,
						points:
							sample.points[reasoning.cards.findIndex(c => c.card.index === pick)],
					}))
				: [];
	const searched = progress(reasoning);
	return (
		<div className="flex flex-col gap-7">
			{reasoning.kind !== "network" && (
				<div className="grid grid-cols-2 gap-4">
					{expected !== null && (
						<Figure
							value={Math.round(expected)}
							caption={m.reasoning_forecast()}
							className="text-data"
						/>
					)}
					{searched && (
						<Figure
							value={searched.done}
							caption={m.reasoning_iterations({ total: searched.total })}
						/>
					)}
				</div>
			)}

			{reasoning.kind === "exact" && (
				<p className="text-text-soft leading-relaxed">{m.reasoning_exact()}</p>
			)}
			{reasoning.kind === "network" && <NetworkView reasoning={reasoning} />}

			{hypotheses.length > 0 && (
				<section className="flex flex-col gap-2">
					<h3 className="text-[15px] font-semibold">
						{opponent
							? m.reasoning_hypotheses_of({ name: opponent })
							: m.reasoning_hypotheses()}
					</h3>
					<HypothesisList hypotheses={hypotheses.slice(0, 3)} />
				</section>
			)}

			<section className="relative flex flex-col gap-3">
				<div className="flex items-center justify-between gap-3">
					<h3 className="text-[15px] font-semibold">
						{reasoning.kind === "search" || reasoning.kind === "sampling"
							? m.reasoning_cards()
							: reasoning.kind === "network"
								? m.reasoning_network_cards()
								: m.reasoning_exact_cards()}
					</h3>
					{revealed && onToggle && (
						<button
							type="button"
							onClick={onToggle}
							className="text-text-soft hover:text-text -my-2 h-10 shrink-0 text-sm underline-offset-4 hover:underline"
						>
							{m.reasoning_hide()}
						</button>
					)}
				</div>
				<CardRowList
					rows={rows}
					pick={pick}
					notch={reasoning.kind !== "network"}
					aria-hidden={!revealed}
					className={cn("transition-[filter]", !revealed && "blur-md")}
				/>
				{!revealed && onToggle && (
					<div className="absolute inset-x-0 top-9 bottom-0 flex items-center justify-center">
						<button
							type="button"
							onClick={onToggle}
							className="action h-11 rounded-full px-5 text-[15px] font-semibold"
						>
							{m.reasoning_reveal()}
						</button>
					</div>
				)}
			</section>
		</div>
	);
}

/** The rows of a reasoning that weighs cards, and the card it picks. A figure is points out of 120, or the network's
 * probability. */
export function cardRows(reasoning: Exclude<Reasoning, { kind: "random" | "rule" }>): {
	rows: CardRow[];
	pick: number | undefined;
} {
	const points = (points: number) => m.reasoning_points({ points: Math.round(points) });
	switch (reasoning.kind) {
		case "search":
			return {
				pick: mostVisited(reasoning)?.card.index,
				rows: reasoning.cards.map(c => ({
					card: c.card,
					figure: `${points(c.expectedPoints)} · ${m.reasoning_visits({ visits: c.visits })}`,
					share: c.expectedPoints / 120,
				})),
			};
		case "sampling":
			return {
				pick: bestSampled(reasoning).card.index,
				rows: reasoning.cards.map(c => ({
					card: c.card,
					figure: points(c.expectedPoints),
					share: c.expectedPoints / 120,
				})),
			};
		case "network":
			return {
				pick: mostLikely(reasoning).card.index,
				rows: reasoning.cards.map(c => ({
					card: c.card,
					figure: m.reasoning_probability({ percent: Math.round(c.probability * 100) }),
					share: c.probability,
				})),
			};
		case "exact":
			return {
				pick: reasoning.results.reduce((a, b) => (b.points > a.points ? b : a)).card
					.index,
				rows: reasoning.results.map(r => ({
					card: r.card,
					figure: points(r.points),
					share: r.points / 120,
				})),
			};
	}
}

/** The latest deals a search imagined, newest first: the opponent's hand in each and the points it gave. */
export function HypothesisList({
	hypotheses,
}: {
	hypotheses: { iteration: number; hand: Card[]; points: number }[];
}) {
	return (
		<ul className="flex flex-col gap-1">
			{hypotheses.map((h, i) => (
				<li
					key={h.iteration}
					className={cn(
						"flex items-center gap-1.5 rounded-2xl p-1.5 pr-3",
						i === 0 ? "bg-raised" : "text-text-soft"
					)}
				>
					{h.hand.map(card => (
						<CardFace
							key={card.index}
							card={card}
							className="h-14 w-9 rounded-[6px] [&_span]:hidden"
						/>
					))}
					<span className="ml-2 text-sm">
						{m.reasoning_hypothesis({ n: h.iteration })}
					</span>
					<span className="ml-auto font-mono">{h.points}</span>
				</li>
			))}
		</ul>
	);
}

export interface CardRow {
	card: Card;
	figure: string;
	/** How much of its bar is filled, 0 to 1. */
	share: number;
}

/** One row per card the bot weighs: its figure and a bar, the bot's pick in orange. `notch` marks 61 points. */
export function CardRowList({
	rows,
	pick,
	notch,
	className,
	...props
}: {
	rows: CardRow[];
	pick: number | undefined;
	notch: boolean;
	className?: string;
	"aria-hidden"?: boolean;
}) {
	return (
		<ul className={cn("flex flex-col gap-3.5", className)} {...props}>
			{rows.map(row => (
				<li key={row.card.index} className="flex items-center gap-3">
					<CardFace
						card={row.card}
						className="h-15 w-9.5 shrink-0 rounded-[6px] [&_span]:hidden"
					/>
					<div className="flex min-w-0 flex-1 flex-col gap-2">
						{/* On a narrow panel the figure goes under the name before either breaks mid-phrase. */}
						<div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[15px]">
							<span className={cn(row.card.index === pick && "text-signal-ink")}>
								{cardName(row.card)}
								{row.card.index === pick && ` · ${m.reasoning_picks()}`}
							</span>
							<span className="text-text-soft font-mono text-sm whitespace-nowrap">
								{row.figure}
							</span>
						</div>
						<div className="bg-raised relative h-2 rounded-full">
							<div
								className={cn(
									"bg-data absolute inset-y-0 left-0 rounded-full",
									row.card.index !== pick && "opacity-55"
								)}
								style={{ width: `${row.share * 100}%` }}
							/>
							{notch && (
								<div
									className="bg-signal absolute -top-1 h-4 w-0.5"
									style={{ left: `${(61 / 120) * 100}%` }}
								/>
							)}
						</div>
					</div>
				</li>
			))}
		</ul>
	);
}

export function Figure({
	value,
	caption,
	className,
}: {
	value: number;
	caption: string;
	className?: string;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<span className={cn("font-mono text-[44px] leading-none", className)}>
				{count(value)}
			</span>
			<span className="text-text-soft text-sm">{caption}</span>
		</div>
	);
}
