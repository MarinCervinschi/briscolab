import { useRef, useState } from "react";

import { Link, createFileRoute } from "@tanstack/react-router";

import { Atmosphere } from "@/components/atmosphere";
import { BotAvatar } from "@/components/bot-avatar";
import { ArrowRightIcon, GithubIcon, PauseIcon, PlayIcon } from "@/components/icons";
import { Deal } from "@/components/landing/deal";
import { Hero } from "@/components/landing/hero";
import { Ratings } from "@/components/landing/ratings";
import { Training } from "@/components/landing/training";
import { Ways } from "@/components/landing/ways";
import { REPOSITORY, SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { botName } from "@/lib/bots";
import { cn } from "@/lib/cn";
import { LEADERBOARD_RUN, getRun, ranking } from "@/lib/lab/results";
import { useReveal } from "@/lib/motion";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

export const Route = createFileRoute("/")({
	head: () => ({ meta: [{ title: `Briscolab · ${m.footer_about()}` }] }),
	component: Landing,
});

const BUILT_WITH = ["Rust", "WebAssembly", "PyTorch", "MLflow"];

/**
 * The landing page (DESIGN.md, "Landing"): what the lab made, shown by pieces of the game's own interface that
 * replay real hands. Its one action is the way into the arena.
 */
function Landing() {
	const page = useRef<HTMLDivElement>(null);
	useReveal(page);
	return (
		<div ref={page} className="overflow-x-clip">
			<Atmosphere />
			<div className="relative z-20 px-4 pt-6 sm:px-8">
				<SiteHeader />
			</div>
			<main id="main" tabIndex={-1} className="focus:outline-none">
				<Hero />
				<Deal />
				<Ways />
				<Ratings />
				<Training />
				<Close />
			</main>
			<div className="px-4 pb-8 sm:px-8">
				<SiteFooter wordmark />
			</div>
		</div>
	);
}

/** The close: the action once more, over the seven robots passing by, then what the site is made with. */
function Close() {
	const run = getRun(LEADERBOARD_RUN)!;
	const bots = ranking(run);
	const [still, setStill] = useState(false);
	const robots = (hidden: boolean) =>
		bots.map(bot => (
			<li
				key={`${bot}-${hidden}`}
				aria-hidden={hidden || undefined}
				className="bg-ground/60 flex h-14 shrink-0 items-center gap-3 rounded-full pr-5 pl-2"
			>
				<BotAvatar bot={bot} className="size-10" />
				<span className="font-semibold">{botName(bot)}</span>
				<span className="text-text-soft font-mono text-sm tabular-nums">
					{`${run.ratings[bot] < 0 ? "−" : "+"}${Math.abs(Math.round(run.ratings[bot])).toLocaleString(getLocale())}`}
				</span>
			</li>
		));
	return (
		<section
			aria-labelledby="close-title"
			className="flex flex-col gap-12 px-4 pb-16 sm:px-8"
		>
			<div
				data-reveal
				data-spot=""
				className="panel relative flex flex-col gap-8 overflow-hidden rounded-[40px] pt-10 sm:pt-16"
			>
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_90%_at_85%_0%,color-mix(in_oklab,var(--color-signal)_26%,transparent),transparent_70%),radial-gradient(60%_90%_at_10%_100%,color-mix(in_oklab,var(--color-data)_30%,transparent),transparent_70%)]"
				/>
				<div className="flex flex-col gap-6 px-6 sm:px-14">
					<h2
						id="close-title"
						data-rise
						className="text-[clamp(2.5rem,5.6vw,5.5rem)] leading-[0.98] font-bold tracking-[-0.045em]"
					>
						{m.landing_close_title()}
					</h2>
					<p data-rise className="max-w-xl text-xl leading-relaxed">
						{m.landing_close_text()}
					</p>
					<div data-rise className="flex flex-wrap items-center gap-x-6 gap-y-3">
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
				{/* The robots pass by without end: the row is there twice, and the second copy is for the eye only. */}
				<div
					data-rise
					className="[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
				>
					<ul
						aria-label={m.landing_bots_label()}
						className={cn(
							"flex w-max [animation:marquee_38s_linear_infinite] gap-3 hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:[animation:none] motion-reduce:flex-wrap motion-reduce:px-6 sm:motion-reduce:px-14",
							still && "[animation-play-state:paused]"
						)}
					>
						{robots(false)}
						<li aria-hidden="true" className="contents motion-reduce:hidden">
							<ul className="contents">{robots(true)}</ul>
						</li>
					</ul>
				</div>
				{/* What moves without end can be stopped. */}
				<div className="flex justify-end px-4 pb-4 motion-reduce:pb-6">
					<button
						type="button"
						onClick={() => setStill(s => !s)}
						aria-label={still ? m.landing_resume_robots() : m.landing_pause_robots()}
						className="glass relative grid size-11 place-items-center rounded-full transition-[scale] active:scale-95 motion-reduce:hidden"
					>
						{still ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
					</button>
				</div>
			</div>
			<div
				data-reveal
				className="flex flex-col gap-x-10 gap-y-5 lg:flex-row lg:items-center lg:justify-between"
			>
				<p data-rise className="text-text-soft text-lg">
					{m.landing_built_with()}
				</p>
				<ul
					data-rise
					className="flex flex-wrap gap-x-10 gap-y-3 text-2xl font-medium lg:flex-1 lg:justify-evenly"
				>
					{BUILT_WITH.map(name => (
						<li key={name}>{name}</li>
					))}
				</ul>
				<a
					data-rise
					href={REPOSITORY}
					className="bg-raised flex h-12 items-center gap-2.5 self-start rounded-full px-5 font-medium transition-shadow hover:shadow-(--glow-data) lg:self-auto"
				>
					<GithubIcon />
					{m.landing_source()}
				</a>
			</div>
		</section>
	);
}
