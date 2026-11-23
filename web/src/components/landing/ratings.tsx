import { type CSSProperties, useEffect, useRef, useState } from "react";

import { Link } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { ArrowRightIcon } from "@/components/icons";
import { count, scoreText } from "@/components/lab/charts";
import { botName } from "@/lib/bots";
import { cn } from "@/lib/cn";
import { LEADERBOARD_RUN, getRun, ranking, scoreAgainst } from "@/lib/lab/results";
import { reducedMotion, usePlayOnce } from "@/lib/motion";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

/**
 * "The network beats the search" (DESIGN.md, "Landing"): the champion's score against PIMC in large figures, and
 * the seven ratings as bars standing on the section's bottom edge, the champion's in orange.
 */
export function Ratings() {
	const section = useRef<HTMLElement>(null);
	const run = getRun(LEADERBOARD_RUN)!;
	const [champion] = ranking(run);
	// Weakest first, so the bars climb to the champion.
	const bots = ranking(run).reverse();
	const score = scoreAgainst(run, champion, "pimc")!;
	const lowest = run.ratings[bots[0]];
	const span = run.ratings[champion] - lowest;
	const counted = usePlayOnce(section, 1.6);
	// The bars start flat only where the script can raise them.
	const [flat, setFlat] = useState(false);
	useEffect(() => {
		const el = section.current;
		if (!el || reducedMotion() || el.getBoundingClientRect().top < innerHeight * 0.9)
			return;
		setFlat(true);
	}, []);
	const raised = !flat || counted > 0;
	const signed = (value: number) =>
		`${value < 0 ? "−" : "+"}${Math.abs(Math.round(value)).toLocaleString(getLocale())}`;

	return (
		<section
			ref={section}
			aria-labelledby="ratings-title"
			className="relative flex flex-col gap-12 pt-20 lg:justify-between lg:pt-24"
		>
			<div aria-hidden="true" className="beam absolute inset-x-0 top-0" />
			{/* The light the bars stand in. */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[70%] bg-[radial-gradient(60%_100%_at_78%_100%,color-mix(in_oklab,var(--color-signal)_22%,transparent),transparent_70%),radial-gradient(70%_100%_at_30%_100%,color-mix(in_oklab,var(--color-data)_22%,transparent),transparent_70%)]"
			/>
			<div className="flex flex-col gap-4 px-4 sm:px-8">
				<p className="font-mono text-[clamp(2.75rem,8vw,8.25rem)] leading-none tracking-[-0.06em] tabular-nums">
					{(score.mean * 100 * easeOut(counted)).toLocaleString(getLocale(), {
						minimumFractionDigits: 1,
						maximumFractionDigits: 1,
					})}
					%
				</p>
				<h2
					id="ratings-title"
					className="text-[clamp(1.375rem,2vw,2rem)] leading-tight font-bold tracking-[-0.02em]"
				>
					{m.landing_arena_title()}
				</h2>
				<p className="max-w-xl text-lg leading-relaxed">
					{m.landing_arena_proof({
						deals: count(run.config.deals),
						score: scoreText(score),
					})}
				</p>
				<Link
					to="/arena"
					className="action mt-2 flex h-12 items-center gap-2.5 self-start rounded-full pr-6 pl-7 font-semibold"
				>
					{m.landing_enter()}
					<ArrowRightIcon />
				</Link>
			</div>
			<figure className="flex flex-col gap-3">
				<figcaption className="text-text-soft px-4 text-sm sm:px-8">
					{m.landing_arena_caption()}
				</figcaption>
				<div
					data-ui
					role="img"
					aria-label={m.landing_arena_chart({
						list: bots.map(b => `${botName(b)} ${signed(run.ratings[b])}`).join(", "),
					})}
					className="flex flex-col gap-1.5 px-4 sm:px-8 lg:grid lg:h-[46svh] lg:grid-cols-7 lg:items-end lg:gap-2 lg:px-0"
				>
					{bots.map((bot, i) => {
						const share = (run.ratings[bot] - lowest) / span;
						return (
							<div
								key={bot}
								className="grid grid-cols-[6.75rem_minmax(0,1fr)] items-center gap-3 lg:flex lg:h-full lg:flex-col lg:justify-end lg:gap-2"
							>
								{/* A phone names the bot beside its bar; from a laptop up the name stands inside it. */}
								<span className="flex min-w-0 items-center gap-2 font-semibold lg:hidden">
									<BotAvatar bot={bot} className="size-7" />
									<span className="truncate">{botName(bot)}</span>
								</span>
								<div className="flex items-center gap-3 lg:contents">
									<span className="font-mono text-[clamp(1.125rem,2vw,2rem)] tabular-nums max-lg:order-last max-lg:w-[4.5ch] max-lg:shrink-0 max-lg:text-right">
										{signed(run.ratings[bot])}
									</span>
									{/* On a phone the track is the same in every row, so a bar's length is its share of it. */}
									<div className="min-w-0 flex-1 lg:contents">
										<div
											className={cn(
												"flex min-w-0 items-end gap-2 rounded-r-[4px] transition-[scale] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] max-lg:h-7 max-lg:w-(--w) max-lg:origin-left lg:h-(--h) lg:w-full lg:shrink-0 lg:origin-bottom lg:rounded-t-[4px] lg:rounded-br-none lg:p-3",
												"[--dir:to_right] lg:[--dir:to_top]",
												bot === champion
													? "text-ground bg-signal shadow-(--glow-signal)"
													: "bg-[linear-gradient(var(--dir),var(--color-raised),color-mix(in_oklab,var(--color-raised)_62%,var(--color-data)))] shadow-[inset_0_1px_0_color-mix(in_oklab,var(--color-text)_18%,transparent)]",
												!raised && "max-lg:scale-x-0 lg:scale-y-0"
											)}
											style={
												{
													"--w": `max(4px, ${share * 100}%)`,
													// A share of the room left under the figure, so the tallest bar is not squeezed to its neighbours' height.
													"--h": `max(3.25rem, calc((100% - 3.75rem) * ${0.06 + share * 0.94}))`,
													transitionDelay: `${i * 70}ms`,
												} as CSSProperties
											}
										>
											<BotAvatar bot={bot} className="size-9 max-lg:hidden" />
											<span className="truncate pb-1.5 font-semibold max-lg:hidden">
												{botName(bot)}
											</span>
										</div>
									</div>
								</div>
							</div>
						);
					})}
				</div>
			</figure>
		</section>
	);
}

const easeOut = (t: number) => 1 - (1 - t) ** 4;
