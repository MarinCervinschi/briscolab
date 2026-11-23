import { type CSSProperties, useEffect, useRef, useState } from "react";

import { Link } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { Chip } from "@/components/chip";
import { CardFace } from "@/components/game/card";
import { ArrowRightIcon, PauseIcon, PlayIcon } from "@/components/icons";
import { LEADER } from "@/engine/consult";
import { type SearchTrace, answerOf, featured, loadIsmctsTrace } from "@/exhibits";
import { searchReasoningAt } from "@/exhibits/replay";
import { BOTS, botName } from "@/lib/bots";
import { theCard } from "@/lib/cards";
import { cn } from "@/lib/cn";
import { mostVisited } from "@/lib/game/reasoning";
import { LEADERBOARD_RUN, getRun } from "@/lib/lab/results";
import { training } from "@/lib/lab/training";
import { useInView, useParallax, usePlayOnce, usePlayback } from "@/lib/motion";
import { count } from "@/lib/numbers";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

// One pass of the scene, then a rest on its last picture before it starts again.
const LOOP_S = 11;
const HOLD_S = 2;
// The scene's moments, as shares of a pass: the search ends, the card sets off, the trick is settled.
const SEARCHED = 0.7;
const SET_OFF = 0.79;
const SETTLED = 0.9;
// How many imagined hands a pass shows, each long enough to be looked at.
const GLIMPSES = 6;

/**
 * The first screen (DESIGN.md, "Landing"): the title beside one living scene. The scene replays a card of ISMCTS
 * on the featured deal from the engine's own record: the hands it imagines for the opponent come and go, the count
 * of each card grows, and the card it settles on travels to the table.
 */
export function Hero() {
	const scene = useRef<HTMLDivElement>(null);
	useParallax(scene);
	const inView = useInView(scene, 0.25);
	const [paused, setPaused] = useState(false);
	const [trace, setTrace] = useState<SearchTrace | null>(null);
	useEffect(() => {
		void loadIsmctsTrace().then(setTrace);
	}, []);
	const progress = usePlayback(inView && !paused && trace !== null, LOOP_S, HOLD_S);

	const answer = answerOf(featured, "ismcts", "search")!;
	const hand = featured.view.hand;
	const total = answer.reasoning.budget;
	const searching = progress < SEARCHED;
	const iterations = searching
		? Math.max(1, Math.ceil((progress / SEARCHED) * total))
		: total;
	const reasoning =
		trace && searching ? searchReasoningAt(trace, iterations) : answer.reasoning;
	const visits = (index: number) =>
		reasoning.cards.find(c => c.card.index === index)?.visits ?? 0;
	const leading = mostVisited(reasoning)?.card.index;
	// The imagined hand on show: one for each stretch of the search, from the engine's record.
	const glimpse = Math.min(GLIMPSES - 1, Math.floor((progress / SEARCHED) * GLIMPSES));
	const imagined =
		trace?.iterations[Math.round(((glimpse + 1) / GLIMPSES) * total) - 1] ?? null;
	const setOff = progress >= SET_OFF;
	const settled = progress >= SETTLED;
	const won = answer.trick.winner === featured.view.seat;
	const played = hand.find(card => card.index === answer.card)!;
	const names = { leader: botName(LEADER), bot: botName("ismcts") };
	// The scene's own line of status: the robot beside it says whose it is.
	const status = searching
		? m.landing_scene_progress({ done: iterations, total })
		: !settled
			? m.landing_plays({ card: theCard(played) })
			: won
				? m.landing_takes({ points: answer.trick.points })
				: m.landing_leaves({ points: answer.trick.points, leader: names.leader });

	return (
		<section aria-labelledby="landing-title" className="relative px-4 sm:px-8">
			<div className="grid items-center gap-x-10 gap-y-10 pt-10 pb-10 lg:min-h-[calc(100svh-9.5rem)] lg:grid-cols-2 lg:pt-4">
				<div className="flex flex-col gap-7">
					<h1
						id="landing-title"
						className="rise-in text-[clamp(2.75rem,12.5vw,4.5rem)] leading-[0.98] font-bold tracking-[-0.045em] lg:text-[clamp(3rem,5.6vw,5.5rem)]"
					>
						{m.landing_title_a()}{" "}
						<span className="text-sweep">{m.landing_title_b()}</span>
					</h1>
					<p
						className="rise-in max-w-xl text-lg leading-relaxed"
						style={{ "--rise": 2 } as CSSProperties}
					>
						{m.landing_lead()}
					</p>
					<div
						className="rise-in flex flex-wrap items-center gap-x-6 gap-y-3"
						style={{ "--rise": 3 } as CSSProperties}
					>
						<Link
							to="/arena"
							className="action flex h-13 items-center gap-2.5 rounded-full pr-6 pl-7 text-[17px] font-semibold"
						>
							{m.landing_enter()}
							<ArrowRightIcon />
						</Link>
						<Link
							to="/rules"
							className="flex h-12 items-center underline underline-offset-4"
						>
							{m.landing_rules()}
						</Link>
					</div>
				</div>

				<div
					ref={scene}
					className="rise-in [container-type:size] relative aspect-[1/1.08] w-full sm:aspect-[5/4.2] lg:aspect-[5/4.4]"
					style={{ "--rise": 4 } as CSSProperties}
				>
					<div
						role="img"
						aria-label={m.landing_reel_table({
							...names,
							lead: theCard(featured.lead),
							card: theCard(played),
						})}
						className="absolute inset-0"
					>
						{/* The bench: a pool of light and a floor of lines that runs to the horizon. */}
						<div className="absolute inset-x-[2%] bottom-0 h-[64%] rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-data)_34%,transparent),transparent)]" />
						<div className="absolute inset-x-[-6%] bottom-0 h-[52%] origin-bottom [transform:perspective(70cqh)_rotateX(62deg)] bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-data)_38%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--color-data)_38%,transparent)_1px,transparent_1px)] [mask-image:linear-gradient(to_top,black_20%,transparent)] [background-size:8cqw_8cqw]" />

						{/* The opponent and the card it led. */}
						<Layer depth={10} className="top-[3%] left-[3%]">
							<Chip
								avatar={
									<BotAvatar bot={LEADER} className="size-6 max-[359px]:hidden" />
								}
							>
								{m.landing_deal_leads({ leader: names.leader })}
							</Chip>
						</Layer>
						<Layer depth={10} className="top-[12%] left-[9%] -rotate-[7deg]">
							<CardFace
								card={featured.lead}
								className={cn(
									"card-lit h-[30cqh] w-[18.3cqh] outline-2 outline-offset-3 transition-[outline-color] duration-300",
									settled && !won ? "outline-signal" : "outline-transparent"
								)}
							/>
						</Layer>

						{/* What ISMCTS imagines in the opponent's hand: one deal after another, never the real one. */}
						<Layer depth={16} className="top-[3%] right-[3%]">
							<Chip tone="data">{m.landing_scene_imagines({ bot: names.bot })}</Chip>
						</Layer>
						{imagined && (
							<Layer
								key={glimpse}
								depth={16}
								className={cn(
									"top-[13%] right-[4%] transition-opacity duration-500",
									searching ? "pop-in opacity-100" : "opacity-25"
								)}
							>
								<div className="flex gap-[1.6cqh]">
									{imagined.hand.map((card, i) => (
										<CardFace
											key={card}
											card={trace!.deck[card]}
											className={cn(
												"outline-data/70 h-[21cqh] w-[12.8cqh] rounded-[8px] opacity-80 outline-1 outline-offset-2 outline-dashed [&_span]:text-[11px]",
												i === 0 ? "rotate-[3deg]" : "translate-y-[1cqh] rotate-[8deg]"
											)}
										/>
									))}
								</div>
							</Layer>
						)}
						<svg
							viewBox="0 0 100 100"
							preserveAspectRatio="none"
							className={cn(
								"absolute inset-0 h-full w-full transition-opacity duration-500",
								searching ? "opacity-100" : "opacity-0"
							)}
						>
							{COLUMNS.map(x => (
								<path
									key={x}
									d={`M82 36 C 82 42, ${x} 37, ${x} 43.5`}
									fill="none"
									stroke="var(--color-data)"
									strokeWidth="1.25"
									strokeDasharray="1.5 5"
									strokeLinecap="round"
									vectorEffect="non-scaling-stroke"
									className={cn(
										"animate-[flow_1.1s_linear_infinite] motion-reduce:animate-none",
										paused && "[animation-play-state:paused]"
									)}
								/>
							))}
						</svg>

						{/* Its three cards, each under the count of the deals that went through it. */}
						{hand.map((card, i) => {
							const pick = card.index === answer.card;
							const flown = pick && setOff;
							const share = visits(card.index) / Math.max(1, iterations);
							const ahead = card.index === leading;
							return (
								<div key={card.index}>
									<Layer
										depth={6}
										className={cn(
											"top-[44%] w-[22cqw] -translate-x-1/2 transition-opacity duration-500",
											flown && "opacity-0"
										)}
										style={{ left: `${COLUMNS[i]}%` }}
									>
										<div className="flex flex-col gap-[0.9cqh]">
											<span
												className={cn(
													"self-center font-mono text-[clamp(12px,2.6cqh,15px)] whitespace-nowrap tabular-nums transition-colors",
													ahead && !searching
														? "text-signal-ink"
														: ahead
															? "text-text"
															: "text-text-soft"
												)}
											>
												{m.landing_scene_visits({ visits: visits(card.index) })}
											</span>
											<span className="bg-raised/80 relative block h-[1cqh] min-h-1 overflow-hidden rounded-full">
												<span
													className={cn(
														"absolute inset-y-0 left-0 rounded-full transition-colors duration-300",
														ahead && !searching ? "bg-signal" : "bg-data"
													)}
													style={{ width: `${share * 100}%` }}
												/>
											</span>
										</div>
									</Layer>
									<Layer
										depth={flown ? 10 : 3}
										className="transition-[left,top,rotate,scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
										style={{
											// On the table it lands beside the card led, clear of the label above it at every width.
											left: flown ? "34%" : `${COLUMNS[i]}%`,
											top: flown ? "12%" : pick && !searching ? "49%" : "52%",
											rotate: flown ? "6deg" : `${(i - 1) * 6}deg`,
											scale: flown ? "0.82" : "1",
											zIndex: flown ? 2 : 1,
										}}
									>
										<CardFace
											card={card}
											className={cn(
												"card-lit h-[36cqh] w-[22cqh] origin-top -translate-x-1/2 outline-2 outline-offset-3 transition-[outline-color] duration-300",
												(pick && !searching && !flown) || (flown && settled && won)
													? "outline-signal"
													: "outline-transparent"
											)}
										/>
									</Layer>
								</div>
							);
						})}
					</div>

					{/* What is happening, in the words the game uses, and the way to stop it. */}
					<div className="absolute inset-x-[3%] bottom-0 z-10 flex items-center justify-between gap-3">
						<Chip
							tone={settled ? "signal" : undefined}
							avatar={<BotAvatar bot="ismcts" className="size-6 max-[359px]:hidden" />}
							className="min-w-0"
						>
							<span className="truncate tabular-nums">{status}</span>
						</Chip>
						<button
							type="button"
							onClick={() => setPaused(p => !p)}
							aria-label={paused ? m.watch_resume() : m.watch_pause()}
							className="glass relative grid size-11 shrink-0 place-items-center rounded-full transition-[scale] active:scale-95 motion-reduce:hidden"
						>
							{paused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
						</button>
					</div>
				</div>
			</div>
			<Figures />
		</section>
	);
}

// Where the three cards stand across the scene, in percent.
const COLUMNS = [23, 50, 77];

/** A part of the scene that shifts a little with the pointer: the further back, the more. */
function Layer({
	depth,
	className,
	style,
	children,
}: {
	depth: number;
	className?: string;
	style?: CSSProperties;
	children: React.ReactNode;
}) {
	return (
		<div className={cn("absolute", className)} style={style}>
			<div
				className="transition-[translate] duration-300 ease-out"
				style={{
					translate: `calc(var(--px, 0) * ${depth}px) calc(var(--py, 0) * ${depth * 0.6}px)`,
				}}
			>
				{children}
			</div>
		</div>
	);
}

/** Four numbers of the lab under the first screen, each counted up once, with a beam above them. */
function Figures() {
	const row = useRef<HTMLDListElement>(null);
	const counted = usePlayOnce(row, 1.8);
	const run = getRun(LEADERBOARD_RUN)!;
	const figures = [
		{ value: BOTS.length, digits: 0, label: m.landing_stat_bots() },
		{ value: run.config.deals, digits: 0, label: m.landing_stat_deals() },
		{
			value: training.evals.at(-1)!.games / 1e6,
			digits: 1,
			label: m.landing_stat_games(),
		},
		{
			value: answerOf(featured, "ismcts", "search")!.reasoning.budget,
			digits: 0,
			label: m.landing_stat_hypotheses(),
		},
	];
	const eased = 1 - (1 - counted) ** 4;
	return (
		<div className="flex flex-col gap-8 pb-6">
			<div aria-hidden="true" className="beam" />
			<dl ref={row} className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
				{figures.map(figure => (
					<div key={figure.label} className="flex flex-col-reverse justify-end gap-2">
						<dt className="text-text-soft max-w-[22ch] text-[15px] leading-snug">
							{figure.label}
						</dt>
						<dd className="font-mono text-[clamp(2rem,4.2vw,3.5rem)] leading-none tracking-[-0.05em] tabular-nums">
							{figure.digits === 0
								? count(Math.round(figure.value * eased))
								: (figure.value * eased).toLocaleString(getLocale(), {
										minimumFractionDigits: figure.digits,
										maximumFractionDigits: figure.digits,
									})}
						</dd>
					</div>
				))}
			</dl>
		</div>
	);
}
