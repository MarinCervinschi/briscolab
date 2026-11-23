import { type ReactNode, useEffect, useState } from "react";

import { HandTable } from "@/components/exhibits/hand-table";
import { CardFace } from "@/components/game/card";
import { CardRowList, cardRows } from "@/components/game/reasoning-view";
import { LEADER } from "@/engine/consult";
import { type SamplingTrace, featured, loadPimcTrace } from "@/exhibits";
import { samplingReasoningAt, samplingTally } from "@/exhibits/replay";
import { botName } from "@/lib/bots";
import { cardName } from "@/lib/cards";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

import { Scrub, Stepper, useScrub } from "./stepper";

const decimal = (x: number) =>
	x.toLocaleString(getLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * PIMC on the site's featured hand, in five steps: what it knows, one imagined deal, each card tried on it, the
 * same on every deal, and the card it plays. Every number is the engine's, recorded by scripts/exhibits.mjs.
 */
export function PimcSteps({ children }: { children: ReactNode }) {
	const [trace, setTrace] = useState<SamplingTrace | null>(null);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		loadPimcTrace().then(setTrace, () => setFailed(true));
	}, []);
	return (
		<Stepper
			figure={step =>
				step === 0 ? (
					<Known />
				) : trace ? (
					<Figure step={step} trace={trace} />
				) : (
					<p
						role={failed ? "alert" : "status"}
						className="text-text-soft grid min-h-48 place-items-center text-sm"
					>
						{failed ? m.steps_error() : m.steps_loading()}
					</p>
				)
			}
		>
			{children}
		</Stepper>
	);
}

/** The hand, and how many cards the bot cannot place. */
function Known() {
	const { view } = featured;
	const opponent = view.handLens[1 - view.seat];
	// The face-up briscola is in the deck's count, and known.
	const deck = view.deckLen - 1;
	return (
		<div className="flex flex-col gap-4">
			<HandTable position={featured} bare />
			<p className="text-[15px]">
				<span className="font-semibold">
					{m.steps_unknown_title({ count: opponent + deck })}
				</span>
				<span className="text-text-soft">
					{" "}
					· {m.steps_unknown({ hand: opponent, leader: botName(LEADER), deck })}
				</span>
			</p>
		</div>
	);
}

function Figure({ step, trace }: { step: number; trace: SamplingTrace }) {
	const total = trace.deals.length;
	const scrub = useScrub(step === 3 ? total : 0, 8);
	const first = trace.deals[0];
	const cards = trace.cards.map(card => trace.deck[card]);
	if (step === 1 || step === 2)
		return (
			<div className="flex flex-wrap items-end gap-x-10 gap-y-5">
				<figure className="flex flex-col gap-2.5">
					<figcaption className="text-text-soft text-[15px]">
						{m.steps_imagined_hand({ leader: botName(LEADER) })}
					</figcaption>
					<div className="flex gap-2.5">
						{first.hand.map(card => (
							<CardFace
								key={card}
								card={trace.deck[card]}
								className="pop-in h-[7.4rem] w-[4.5rem]"
							/>
						))}
					</div>
				</figure>
				{step === 2 && (
					<figure className="flex flex-col gap-2.5">
						<figcaption className="text-text-soft text-[15px]">
							{m.steps_points_each()}
						</figcaption>
						<div className="flex gap-2.5">
							{cards.map((card, i) => (
								<div
									key={card.index}
									className="pop-in flex flex-col items-center gap-2"
								>
									<CardFace card={card} className="h-[7.4rem] w-[4.5rem]" />
									<span className="font-mono text-lg tabular-nums">
										{first.points[i]}
									</span>
								</div>
							))}
						</div>
					</figure>
				)}
			</div>
		);
	if (step === 3) {
		const tally = samplingTally(trace, scrub.value);
		return (
			<div className="flex flex-col gap-4">
				<p className="text-text-soft text-right text-sm">{m.steps_mean_header()}</p>
				<div
					role="img"
					aria-label={m.steps_grid_label()}
					className="-mt-2 flex flex-col gap-1.5"
				>
					{cards.map((card, row) => (
						<div key={card.index} className="flex items-center gap-3">
							<CardFace
								card={card}
								className="h-[3.4rem] w-[2.1rem] shrink-0 rounded-[5px] [&_span]:hidden"
							/>
							<div
								className="grid h-[3.4rem] min-w-0 flex-1 gap-px"
								style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
							>
								{trace.deals.map((deal, i) => (
									<span
										key={i}
										className="rounded-[1px]"
										style={{
											background:
												i < scrub.value
													? `color-mix(in oklab, var(--color-data) ${Math.round((deal.points[row] / 120) * 100)}%, var(--color-raised))`
													: "var(--color-raised)",
											opacity: i < scrub.value ? 1 : 0.35,
										}}
									/>
								))}
							</div>
							<span className="w-12 shrink-0 text-right font-mono text-sm tabular-nums">
								{decimal(tally[row].expectedPoints)}
							</span>
						</div>
					))}
				</div>
				<Scrub
					scrub={scrub}
					total={total}
					label={m.steps_scrub_deals()}
					text={m.steps_deal({ n: scrub.value, total })}
					// The means are drawn, not written: the slider reads them out.
					valueText={`${m.steps_deal({ n: scrub.value, total })}: ${cards
						.map((card, i) => `${cardName(card)} ${decimal(tally[i].expectedPoints)}`)
						.join(", ")}`}
				/>
			</div>
		);
	}
	// The means to one decimal: the cards of a hand often end within a point of each other.
	const { rows, pick } = cardRows(samplingReasoningAt(trace, total));
	const means = samplingTally(trace, total);
	return (
		<CardRowList
			rows={rows.map((row, i) => ({
				...row,
				figure: m.steps_mean({ points: decimal(means[i].expectedPoints) }),
			}))}
			pick={pick}
			notch
		/>
	);
}
