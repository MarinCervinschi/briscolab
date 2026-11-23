import { type CSSProperties, useState } from "react";

import { Link, createFileRoute } from "@tanstack/react-router";

import { Atmosphere } from "@/components/atmosphere";
import { BotAvatar } from "@/components/bot-avatar";
import {
	ArrowUpRightIcon,
	CheckIcon,
	ChevronDownIcon,
	CloseIcon,
	CrownIcon,
	EyeIcon,
	PlayIcon,
	SwordsIcon,
} from "@/components/icons";
import { ScoreTrack, count, scoreText } from "@/components/lab/charts";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { type BotId, botName, botSummary, isBot } from "@/lib/bots";
import { cn } from "@/lib/cn";
import {
	LEADERBOARD_RUN,
	type Run,
	decisive,
	getRun,
	ranking,
	scoreAgainst,
} from "@/lib/lab/results";
import { levelOf } from "@/lib/levels";
import { pageTitle } from "@/lib/title";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref } from "@/paraglide/runtime";

export const Route = createFileRoute("/arena")({
	head: () => ({ meta: [{ title: pageTitle(m.arena_title()) }] }),
	component: Arena,
});

// A row's columns from a laptop up: rank, robot, name, bar, rating, actions. Fixed widths keep them aligned across
// rows; a tablet has no room for all six, so there a row is stacked as on a phone.
const COLUMNS = "lg:grid-cols-[1.5rem_3rem_minmax(0,1fr)_9rem_3.5rem_19.5rem]";

/** A rating with its sign, as a whole number: `+168`, `−343`. */
function rating(value: number): string {
	const rounded = Math.round(value);
	return `${rounded < 0 ? "−" : "+"}${Math.abs(rounded).toLocaleString(getLocale())}`;
}

const rise = (n: number) => ({ "--rise": n }) as CSSProperties;

/**
 * The arena (DESIGN.md, "Arena"): the bots ranked by the published round robin. A person challenges one, or picks
 * two and watches them play; the dock at the bottom holds that pair.
 */
function Arena() {
	const run = getRun(LEADERBOARD_RUN)!;
	const bots = ranking(run).filter(isBot);
	const [champion, second] = bots;
	// The game to watch: its first bot leads the first trick. It opens on the two strongest.
	const [pair, setPair] = useState<BotId[]>(() => bots.slice(0, 2));
	const [open, setOpen] = useState<BotId | null>(null);
	const toggle = (bot: BotId) =>
		setPair(current =>
			current.includes(bot)
				? current.filter(b => b !== bot)
				: // A third pick takes the place of the older of the two.
					[...current.slice(-1), bot]
		);
	const ratings = bots.map(b => run.ratings[b]);
	const lowest = Math.min(...ratings);
	const span = Math.max(...ratings) - lowest;
	const level = levelOf(champion);

	return (
		<div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-8 px-4 pt-6 pb-36 sm:gap-10 sm:px-8">
			<Atmosphere />
			<SiteHeader current="arena" />
			<main
				id="main"
				tabIndex={-1}
				className="flex flex-col gap-[inherit] focus:outline-none"
			>
				<section className="grid gap-x-10 gap-y-8 pt-2 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-end">
					<div className="flex flex-col gap-4">
						<h1 className="rise-in text-[clamp(2.5rem,6vw,4.25rem)] leading-none font-bold tracking-[-0.045em]">
							{m.arena_title()}
						</h1>
						<p className="rise-in max-w-xl text-lg leading-relaxed" style={rise(1)}>
							{m.arena_lead({ deals: count(run.config.deals) })}
						</p>
						<p
							className="rise-in flex flex-wrap gap-x-6 gap-y-2 text-[15px]"
							style={rise(2)}
						>
							{[
								{ href: "/lab/arena", text: m.arena_method() },
								{ href: `/lab/runs/${run.name}`, text: m.arena_run() },
							].map(link => (
								<a
									key={link.href}
									href={localizeHref(link.href)}
									className="flex min-h-11 items-center gap-1 underline underline-offset-4"
								>
									{link.text}
									<ArrowUpRightIcon size={16} />
								</a>
							))}
						</p>
					</div>
					{/* The champion, lit: the shortest way into a game. */}
					<aside
						data-spot=""
						aria-label={m.arena_champion()}
						className="group/champion rise-in panel panel-hot grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-4 rounded-[28px] p-5"
						style={rise(3)}
					>
						<BotAvatar
							bot={champion}
							// It rises twice as the page arrives, then only while the pointer is on its card.
							className="size-16 drop-shadow-[0_10px_24px_color-mix(in_oklab,var(--color-signal)_60%,transparent)] motion-safe:[animation:hover-float_2.4s_ease-in-out_2] motion-safe:group-hover/champion:[animation:hover-float_2.4s_ease-in-out_infinite] sm:row-span-2 sm:size-20"
						/>
						<div className="flex min-w-0 flex-col gap-2">
							<p className="text-signal-ink flex items-center gap-1.5 text-sm font-medium">
								<CrownIcon size={18} />
								{m.arena_champion()}
							</p>
							<p className="flex items-baseline gap-3">
								<span className="text-2xl font-bold tracking-tight">
									{botName(champion)}
								</span>
								<span className="font-mono text-lg tabular-nums">
									{rating(run.ratings[champion])}
								</span>
							</p>
							<p className="text-text-soft text-sm leading-snug">
								{m.arena_champion_score({
									score: scoreText(scoreAgainst(run, champion, second)!),
									bot: botName(second),
								})}
							</p>
						</div>
						{level && (
							<Link
								to="/play"
								search={{ level: level.id, seed: undefined }}
								className="action col-span-2 flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold sm:col-span-1 sm:col-start-2 sm:justify-self-start"
							>
								<SwordsIcon size={18} />
								{m.arena_challenge_champion()}
							</Link>
						)}
					</aside>
				</section>

				<section aria-labelledby="board-title" className="flex flex-col gap-3">
					<div
						className={cn(
							"text-text-soft flex items-baseline justify-between gap-x-4 px-4 text-sm sm:px-5 lg:grid",
							COLUMNS
						)}
					>
						<h2
							id="board-title"
							className="text-text text-base font-semibold lg:col-span-4"
						>
							{m.arena_board()}
						</h2>
						<span className="lg:text-right">{m.arena_rating()}</span>
					</div>
					<ol className="flex flex-col gap-2.5">
						{bots.map((bot, i) => (
							<Row
								key={bot}
								run={run}
								bot={bot}
								rank={i + 1}
								share={(run.ratings[bot] - lowest) / span}
								picked={pair.includes(bot)}
								onPick={() => toggle(bot)}
								open={open === bot}
								onOpen={() => setOpen(o => (o === bot ? null : bot))}
								others={bots.filter(b => b !== bot)}
							/>
						))}
					</ol>
					<p className="text-text-soft max-w-[70ch] px-4 pt-2 text-sm leading-relaxed sm:px-5">
						{m.arena_rating_note()}
					</p>
				</section>
			</main>
			<div className="mt-auto pt-8">
				<SiteFooter />
			</div>
			<Dock
				run={run}
				pair={pair}
				onRemove={bot => {
					toggle(bot);
					// The bot's button in the dock is gone: the focus goes to its "Guarda" in the list.
					document.getElementById(`watch-${bot}`)?.focus();
				}}
			/>
		</div>
	);
}

function Row({
	run,
	bot,
	rank,
	share,
	picked,
	onPick,
	open,
	onOpen,
	others,
}: {
	run: Run;
	bot: BotId;
	rank: number;
	/** Where its rating sits between the weakest bot's and the strongest's, 0 to 1. */
	share: number;
	picked: boolean;
	onPick: () => void;
	open: boolean;
	onOpen: () => void;
	others: BotId[];
}) {
	const level = levelOf(bot);
	const champion = rank === 1;
	const pill =
		"flex h-11 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap";
	return (
		<li
			data-spot=""
			className={cn("rise-in panel rounded-[24px]", champion && "panel-hot")}
			style={rise(rank + 3)}
		>
			<div
				className={cn(
					"grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 p-4 sm:gap-x-4 sm:p-5",
					COLUMNS
				)}
			>
				<span className="text-text-soft font-mono text-sm max-lg:hidden">{rank}</span>
				<BotAvatar bot={bot} className="size-11 sm:size-12" />
				<div className="flex min-w-0 flex-col gap-0.5">
					<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
						<span className="text-text-soft font-mono text-sm lg:hidden">{rank}</span>
						<h3 className="flex items-center gap-1.5 text-lg leading-tight font-semibold">
							{botName(bot)}
							{champion && <CrownIcon size={18} className="text-signal-ink" />}
						</h3>
						{level && (
							<span className="bg-raised text-text-soft flex h-6 items-center rounded-full px-2.5 text-xs">
								{m.arena_level({ level: level.name() })}
							</span>
						)}
					</div>
					<p className="text-text-soft text-sm leading-snug">{botSummary(bot)}</p>
				</div>
				<span
					aria-hidden="true"
					className="bg-raised relative h-2 rounded-full max-lg:col-span-3 max-lg:row-start-2"
				>
					<span
						className={cn(
							"grow-x absolute inset-y-0 left-0 rounded-full",
							champion
								? "bg-[linear-gradient(90deg,color-mix(in_oklab,var(--color-signal)_55%,var(--color-raised)),var(--color-signal))] shadow-[0_0_14px_color-mix(in_oklab,var(--color-signal)_70%,transparent)]"
								: "bg-[linear-gradient(90deg,color-mix(in_oklab,var(--color-data)_45%,var(--color-raised)),var(--color-data))]"
						)}
						style={{ width: `max(4px, ${share * 100}%)`, ...rise(rank + 3) }}
					/>
				</span>
				<span className="text-right font-mono text-xl tabular-nums">
					{rating(run.ratings[bot])}
				</span>
				<div className="flex items-center gap-2 max-lg:col-span-3 max-lg:row-start-3">
					{level ? (
						<Link
							to="/play"
							search={{ level: level.id, seed: undefined }}
							aria-label={m.arena_challenge_label({
								bot: botName(bot),
								level: level.name(),
							})}
							className={cn(pill, "action max-lg:flex-1 lg:w-[8.5rem]")}
						>
							<SwordsIcon size={18} className="shrink-0 max-[359px]:hidden" />
							{m.arena_challenge()}
						</Link>
					) : (
						<span className="text-text-soft flex h-11 items-center px-1 text-sm max-lg:flex-1 lg:w-[8.5rem] lg:justify-center lg:text-center lg:leading-tight">
							{m.arena_watch_only()}
						</span>
					)}
					<button
						type="button"
						id={`watch-${bot}`}
						aria-pressed={picked}
						aria-label={m.arena_watch_label({ bot: botName(bot) })}
						onClick={onPick}
						className={cn(
							pill,
							"bg-raised transition-[scale,box-shadow] active:scale-95 max-lg:flex-1 lg:w-[7.25rem]",
							picked && "ring-text shadow-(--glow-data) ring-2 ring-inset"
						)}
					>
						{picked ? <CheckIcon size={18} /> : <EyeIcon size={18} />}
						{m.arena_watch()}
					</button>
					<button
						type="button"
						aria-expanded={open}
						aria-controls={`against-${bot}`}
						aria-label={m.arena_details_label({ bot: botName(bot) })}
						onClick={onOpen}
						className="hover:bg-raised grid size-11 shrink-0 place-items-center rounded-full transition-[scale,background-color] active:scale-95"
					>
						<ChevronDownIcon
							size={18}
							className={cn("transition-transform duration-300", open && "rotate-180")}
						/>
					</button>
				</div>
			</div>
			{/* The panel opens by growing its grid row, so its height needs no measuring. */}
			<div
				id={`against-${bot}`}
				className={cn(
					"grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
					open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
				)}
			>
				<div className={cn("overflow-hidden", !open && "invisible")}>
					<div className="flex flex-col gap-4 px-4 pb-5 sm:px-5 lg:pl-[6.5rem]">
						<h4 className="text-[15px] font-semibold">{m.arena_details()}</h4>
						<ul className="flex flex-col gap-2">
							{others.map(other => {
								const score = scoreAgainst(run, bot, other);
								if (!score) return null;
								return (
									<li
										key={other}
										className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_8rem]"
									>
										<span className="flex min-w-0 items-center gap-2">
											<BotAvatar bot={other} className="size-6" />
											<span className="truncate">{botName(other)}</span>
										</span>
										<span className="block max-sm:col-span-2 max-sm:row-start-2">
											<ScoreTrack score={score} />
										</span>
										<span className="text-text-soft text-right font-mono whitespace-nowrap tabular-nums max-sm:col-start-2 max-sm:row-start-1">
											{decisive(score) ? scoreText(score) : m.arena_tie()}
										</span>
									</li>
								);
							})}
						</ul>
						<a
							href={localizeHref(`/lab/${bot}`)}
							className="flex min-h-11 items-center gap-1 self-start text-[15px] underline underline-offset-4"
						>
							{m.arena_article({ bot: botName(bot) })}
							<ArrowUpRightIcon size={16} />
						</a>
					</div>
				</div>
			</div>
		</li>
	);
}

/** The pair picked to watch, what the arena measured between them, and the way into their game. */
function Dock({
	run,
	pair,
	onRemove,
}: {
	run: Run;
	pair: BotId[];
	onRemove: (bot: BotId) => void;
}) {
	const [first, second] = pair;
	const score = first && second ? scoreAgainst(run, first, second) : undefined;
	let status = m.arena_dock_empty();
	if (first && !second) status = m.arena_dock_one();
	if (first && second && score) {
		const firstWins = score.mean > 0.5;
		status = decisive(score)
			? m.arena_dock_wins({
					winner: botName(firstWins ? first : second),
					loser: botName(firstWins ? second : first),
					score: scoreText(firstWins ? score : scoreAgainst(run, second, first)!),
				})
			: m.arena_dock_tie({ first: botName(first), score: scoreText(score) });
	}
	const slot = (bot: BotId | undefined) =>
		bot ? (
			<button
				key={bot}
				type="button"
				onClick={() => onRemove(bot)}
				aria-label={m.arena_dock_remove({ bot: botName(bot) })}
				className="pop-in bg-surface flex h-11 min-w-0 items-center gap-2 rounded-full text-[15px] font-semibold max-sm:w-11 max-sm:justify-center sm:pr-3 sm:pl-1.5"
			>
				<BotAvatar bot={bot} className="size-8" />
				<span className="truncate max-sm:hidden">{botName(bot)}</span>
				<CloseIcon size={14} className="text-text-soft shrink-0 max-sm:hidden" />
			</button>
		) : (
			<span
				aria-hidden="true"
				className="border-text-faint size-11 shrink-0 rounded-full border-2 border-dashed"
			/>
		);
	const go =
		"flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 font-semibold whitespace-nowrap max-sm:row-start-2";
	// On the narrowest phones the whole label does not fit beside the two robots.
	const goLabel = (
		<>
			<span className="min-[360px]:hidden">{m.arena_watch()}</span>
			<span className="max-[359px]:hidden">{m.arena_dock_go()}</span>
		</>
	);
	return (
		<section
			aria-label={m.arena_dock_label()}
			data-dock=""
			className="glass fixed inset-x-2 bottom-2 z-30 mx-auto grid max-w-3xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 rounded-[28px] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-5 sm:flex sm:gap-4 sm:rounded-full sm:pb-3 sm:pl-4"
		>
			{/* On a phone the sentence names the bots, above their robots and the button. */}
			<div className="flex min-w-0 items-center gap-2 max-sm:row-start-2">
				{slot(first)}
				<span aria-hidden="true" className="text-signal-ink text-sm font-semibold">
					{m.watch_versus()}
				</span>
				{slot(second)}
			</div>
			<p
				aria-live="polite"
				className="text-text-soft min-w-0 flex-1 text-sm leading-snug max-sm:col-span-2 max-sm:row-start-1 max-sm:px-1.5 max-sm:pt-0.5"
			>
				{status}
			</p>
			{first && second ? (
				<Link
					to="/watch"
					search={{ bots: `${first},${second}`, seed: undefined }}
					className={cn(go, "action")}
				>
					<PlayIcon size={16} />
					{goLabel}
				</Link>
			) : (
				<button type="button" disabled className={cn(go, "bg-raised text-text-faint")}>
					<PlayIcon size={16} />
					{goLabel}
				</button>
			)}
		</section>
	);
}
