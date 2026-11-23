import { useEffect, useRef, useState } from "react";

import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";

import { Atmosphere } from "@/components/atmosphere";
import { BotAvatar } from "@/components/bot-avatar";
import { Chip } from "@/components/chip";
import { PlacesContext, newPlaces, reducedMotion } from "@/components/game/moving-card";
import { PointsBar, Scoreboard } from "@/components/game/points-bar";
import { ReasoningView } from "@/components/game/reasoning-view";
import { Result } from "@/components/game/result";
import {
	BotHand,
	DEAL_S,
	Deck,
	Felt,
	Hand,
	Piles,
	SHUFFLE_S,
	type Stage,
	TableCards,
} from "@/components/game/table";
import {
	ChevronLeftIcon,
	CloseIcon,
	PauseIcon,
	PlayIcon,
	SlidersIcon,
	TreeIcon,
} from "@/components/icons";
import { SoundToggle } from "@/components/sound-toggle";
import { Switch } from "@/components/switch";
import { type BotId, botName } from "@/lib/bots";
import { cn } from "@/lib/cn";
import { forecast, progress } from "@/lib/game/reasoning";
import { TRICK_MS } from "@/lib/game/runner";
import { useWatch } from "@/lib/game/use-watch";
import { SPEEDS, type WatchRunner, type WatchState } from "@/lib/game/watch";
import { parseBots } from "@/lib/levels";
import { onRadioKeys } from "@/lib/radio";
import { updateSettings, useSettings } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { pageTitle } from "@/lib/title";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/watch")({
	validateSearch: (search: Record<string, unknown>) => ({
		bots: parseBots(search.bots).join(","),
		seed:
			typeof search.seed === "number" && Number.isInteger(search.seed)
				? search.seed
				: undefined,
	}),
	head: ({ match }) => {
		const [first, second] = parseBots(match.search.bots);
		return {
			meta: [
				{
					title: pageTitle(
						m.watch_title({ first: botName(first), second: botName(second) })
					),
				},
			],
		};
	},
	// The game runs in the browser only: the shell is prerendered, the table is not.
	ssr: false,
	component: Watch,
});

function Watch() {
	const search = Route.useSearch();
	const navigate = useNavigate({ from: "/watch" });
	// A game without a seed gets one, written into the URL so the same deal can be watched again.
	useEffect(() => {
		if (search.seed === undefined)
			void navigate({
				search: s => ({ ...s, seed: crypto.getRandomValues(new Uint32Array(1))[0] }),
				replace: true,
			});
	}, [search.seed, navigate]);
	const [round, setRound] = useState(0);
	if (search.seed === undefined) return null;
	return (
		<Game
			key={`${search.bots}-${search.seed}-${round}`}
			bots={parseBots(search.bots)}
			seed={search.seed}
			onAgain={() => setRound(r => r + 1)}
			onNew={() => void navigate({ search: s => ({ ...s, seed: undefined }) })}
		/>
	);
}

function Game({
	bots,
	seed,
	onAgain,
	onNew,
}: {
	bots: [BotId, BotId];
	seed: number;
	onAgain: () => void;
	onNew: () => void;
}) {
	const { state, runner } = useWatch(bots, seed);
	const navigate = useNavigate();
	const [places] = useState(newPlaces);
	const [stage, setStage] = useState<Stage>(() =>
		reducedMotion() ? "play" : "shuffle"
	);
	const [revealed, setRevealed] = useState(false);
	const [sheet, setSheet] = useState<"reasoning" | "settings" | null>(null);
	const settings = useSettings();
	const [pinned, setPinned] = useState<number | null>(null);
	const names: [string, string] = [botName(bots[0]), botName(bots[1])];
	const views = state?.views;

	// The opening runs once the engine has dealt: the shuffle, then the deal, then the bots play.
	const ready = views !== undefined && views !== null;
	useEffect(() => {
		if (ready && stage === "shuffle") playSound("shuffle");
	}, [ready, stage]);
	useEffect(() => {
		if (!ready || stage === "play") return;
		const timer = setTimeout(
			() => setStage(stage === "shuffle" ? "deal" : "play"),
			(stage === "shuffle" ? SHUFFLE_S : DEAL_S) * 1000
		);
		return () => clearTimeout(timer);
	}, [ready, stage]);
	const over = state?.phase === "over";
	useEffect(() => {
		if (over) playSound("end");
	}, [over]);
	const started = useRef(false);
	useEffect(() => {
		if (ready && stage === "play" && runner && !started.current) {
			started.current = true;
			void runner.play();
		}
	}, [ready, stage, runner]);

	if (!state || !views || !runner) {
		return (
			<main className="text-text-soft flex min-h-dvh flex-col items-center justify-center gap-5 px-4 text-center">
				<Atmosphere />
				<p role={state?.error ? "alert" : "status"}>
					{state?.error ? m.game_error({ message: state.error }) : m.game_loading()}
				</p>
				{state?.error && (
					<Link
						to="/arena"
						className="action flex h-11 items-center rounded-full px-6 font-semibold"
					>
						{m.game_back()}
					</Link>
				)}
			</main>
		);
	}

	const [bottom, top] = views;
	const lastMover = state.moves.at(-1)?.seat ?? null;
	const shownSeat = pinned ?? state.thinking ?? lastMover ?? 0;
	// The bar measures from the top seat: a forecast by the bottom seat is turned around.
	const thinker = state.thinking ?? lastMover;
	const expected = thinker === null ? null : forecast(state.reasoning[thinker]);
	const topForecast =
		expected === null ? null : thinker === 1 ? expected : 120 - expected;
	const trickNo = Math.min(bottom.tricks.length + (state.lastTrick ? 0 : 1), 20);
	const trickMs = TRICK_MS / state.speed;

	const reasoningPanel = (
		<div className="flex flex-col gap-5">
			<div role="tablist" className="bg-ground/60 flex rounded-full p-1">
				{names.map((name, seat) => (
					<button
						key={seat}
						type="button"
						role="tab"
						aria-selected={shownSeat === seat}
						onClick={() => setPinned(seat)}
						className={cn(
							"flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors",
							shownSeat === seat
								? "bg-text text-ground"
								: "text-text-soft hover:text-text"
						)}
					>
						<BotAvatar bot={bots[seat]} className="size-7" />
						{name}
					</button>
				))}
			</div>
			<ReasoningView
				reasoning={state.reasoning[shownSeat]}
				revealed={revealed}
				onToggle={() => setRevealed(r => !r)}
				opponent={names[1 - shownSeat]}
			/>
		</div>
	);

	return (
		<PlacesContext value={places}>
			<div className="game-sizes flex min-h-dvh flex-col">
				<Atmosphere />
				<header className="lg:glass sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 px-4 lg:px-7">
					<Link
						to="/arena"
						aria-label={m.game_back()}
						className="glass relative grid size-11 place-items-center rounded-full lg:hidden"
					>
						<ChevronLeftIcon size={18} />
					</Link>
					<Link to="/" className="hidden text-xl font-bold tracking-tight lg:block">
						Briscolab
					</Link>
					<div className="flex min-w-0 flex-col leading-tight lg:ml-auto lg:flex-row lg:items-center lg:gap-2">
						<h1 className="flex min-w-0 items-center gap-2 text-base font-semibold">
							<span className="flex shrink-0 -space-x-2 max-[359px]:hidden">
								<BotAvatar bot={bots[0]} className="size-7" />
								<BotAvatar bot={bots[1]} className="size-7" />
							</span>
							<span className="line-clamp-2 text-sm leading-tight sm:text-base">
								{m.watch_title({ first: names[0], second: names[1] })}
							</span>
						</h1>
						<span className="text-text-soft text-sm">
							{m.game_trick({ n: trickNo })}
						</span>
					</div>
					<SoundToggle className="ml-auto max-sm:hidden lg:ml-2" />
					<button
						type="button"
						onClick={() => setSheet("settings")}
						aria-label={m.home_settings()}
						className="glass relative ml-auto grid size-11 shrink-0 place-items-center rounded-full sm:hidden"
					>
						<SlidersIcon size={18} />
					</button>
					<button
						type="button"
						onClick={() => setSheet("reasoning")}
						aria-label={m.game_reasoning()}
						className="glass relative grid h-11 shrink-0 place-items-center rounded-full px-3 text-sm font-medium sm:px-4 lg:ml-2 xl:hidden"
					>
						<TreeIcon size={18} className="sm:hidden" />
						<span className="hidden sm:inline">{m.game_reasoning()}</span>
					</button>
					<Link
						to="/arena"
						className="glass relative hidden h-11 shrink-0 items-center rounded-full px-5 text-sm font-medium lg:ml-2 lg:flex"
					>
						{m.game_back()}
					</Link>
				</header>

				<main className="mx-auto grid w-full max-w-[1440px] flex-1 gap-6 px-4 pt-3 pb-4 lg:px-7 lg:pt-6 xl:grid-cols-[minmax(0,1fr)_380px]">
					<section className="flex min-w-0 flex-col gap-3">
						<Controls
							state={state}
							runner={runner}
							revealed={revealed}
							onReveal={() => setRevealed(r => !r)}
						/>
						<div className="flex flex-1 gap-6">
							<div className="hidden shrink-0 py-2 lg:flex">
								<PointsBar
									bot={bottom.points[1]}
									you={bottom.points[0]}
									forecast={topForecast}
									names={names}
								/>
							</div>
							<Felt className="flex min-w-0 flex-1 flex-col px-3 pt-4 pb-[calc(var(--hand-h)*0.62)] lg:px-8 lg:pt-7 lg:pb-[calc(var(--hand-h)*0.42)]">
								<div className="flex items-start gap-3">
									<div className="min-w-0 flex-1">
										<BotHand
											view={bottom}
											label={names[1]}
											stage={stage}
											cards={revealed ? top.hand : undefined}
										/>
									</div>
									<div className="lg:hidden">
										<Scoreboard
											bot={bottom.points[1]}
											you={bottom.points[0]}
											forecast={topForecast}
											names={names}
										/>
									</div>
								</div>
								<Status state={state} stage={stage} names={names} bots={bots} />
								<div className="flex flex-1 items-center gap-3 lg:gap-6">
									<Deck view={bottom} stage={stage} />
									<TableCards
										view={bottom}
										lastTrick={state.lastTrick}
										turnSeats={revealed ? [] : [0, 1]}
										trickMs={trickMs}
									/>
									<Piles view={bottom} names={names} />
								</div>
							</Felt>
						</div>
						<div className="-mt-[calc(var(--hand-h)*0.36)] flex gap-6">
							<div className="hidden w-14 shrink-0 lg:block" />
							<div className="min-w-0 flex-1">
								<Hand
									view={bottom}
									stage={stage}
									canPlay={false}
									faceDown={!revealed}
								/>
							</div>
						</div>
					</section>

					<aside
						aria-label={m.reasoning_title()}
						className="panel hidden max-h-[calc(100dvh-7rem)] flex-col gap-6 self-start overflow-y-auto overscroll-contain rounded-[28px] p-7 xl:sticky xl:top-22 xl:flex"
					>
						<h2 className="text-xl font-semibold">{m.reasoning_title()}</h2>
						{reasoningPanel}
					</aside>
				</main>

				{sheet && (
					<div className="fixed inset-0 z-30 xl:hidden" onClick={() => setSheet(null)}>
						<section
							role="dialog"
							aria-modal="true"
							aria-label={
								sheet === "settings" ? m.home_settings() : m.reasoning_title()
							}
							onKeyDown={e => e.key === "Escape" && setSheet(null)}
							onClick={e => e.stopPropagation()}
							className="glass absolute inset-x-2 bottom-2 flex max-h-[75dvh] flex-col gap-5 overflow-y-auto rounded-[32px] p-5 sm:right-2 sm:left-auto sm:w-[420px]"
						>
							<div className="flex items-center justify-between">
								<h2 className="text-lg font-semibold">
									{sheet === "settings" ? m.home_settings() : m.reasoning_title()}
								</h2>
								<button
									type="button"
									aria-label={
										sheet === "settings" ? m.settings_close() : m.game_close()
									}
									autoFocus
									onClick={() => setSheet(null)}
									className="bg-raised grid size-11 place-items-center rounded-full"
								>
									<CloseIcon size={16} />
								</button>
							</div>
							{sheet === "settings" ? (
								<div className="flex flex-col gap-5">
									<div className="flex items-center justify-between gap-4">
										<span id="sheet-sound" className="font-medium">
											{m.settings_sound()}
										</span>
										<Switch
											checked={settings.sound}
											onChange={sound => updateSettings({ sound })}
											labelledBy="sheet-sound"
										/>
									</div>
									<div className="flex items-center justify-between gap-4">
										<span className="font-medium">{m.watch_speed()}</span>
										<Speeds state={state} runner={runner} />
									</div>
									<div className="flex items-center justify-between gap-4">
										<span id="sheet-reveal" className="font-medium">
											{m.watch_reveal()}
										</span>
										<Switch
											checked={revealed}
											onChange={setRevealed}
											labelledBy="sheet-reveal"
										/>
									</div>
								</div>
							) : (
								reasoningPanel
							)}
						</section>
					</div>
				)}

				{state.phase === "over" && (
					<Result
						view={bottom}
						moves={state.moves}
						seed={seed}
						names={names}
						onAgain={onAgain}
						onNew={onNew}
						onHome={() => void navigate({ to: "/arena" })}
					/>
				)}
			</div>
		</PlacesContext>
	);
}

/** Pause and resume, one card at a time while paused, the speed, and whether the hands are shown; on a phone the
 * last two are in the settings sheet. */
function Controls({
	state,
	runner,
	revealed,
	onReveal,
}: {
	state: WatchState;
	runner: WatchRunner;
	revealed: boolean;
	onReveal: () => void;
}) {
	const button =
		"flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[scale,opacity] active:scale-95";
	return (
		<div className="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onClick={() => (state.paused ? runner.resume() : runner.pause())}
				className={cn(button, state.paused ? "action" : "glass relative")}
			>
				{state.paused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
				{state.paused ? m.watch_resume() : m.watch_pause()}
			</button>
			<button
				type="button"
				onClick={() => runner.step()}
				disabled={!state.paused}
				className={cn(button, "glass relative disabled:opacity-40")}
			>
				{m.watch_step()}
			</button>
			<Speeds state={state} runner={runner} className="max-sm:hidden" />
			<button
				type="button"
				aria-pressed={revealed}
				onClick={onReveal}
				className={cn(button, "glass relative max-sm:hidden")}
			>
				{revealed ? m.watch_hide() : m.watch_reveal()}
			</button>
		</div>
	);
}

function Speeds({
	state,
	runner,
	className,
}: {
	state: WatchState;
	runner: WatchRunner;
	className?: string;
}) {
	return (
		<div
			role="radiogroup"
			aria-label={m.watch_speed()}
			onKeyDown={onRadioKeys}
			className={cn("glass relative flex h-11 rounded-full p-1", className)}
		>
			{SPEEDS.map(speed => (
				<button
					key={speed}
					type="button"
					role="radio"
					aria-checked={state.speed === speed}
					tabIndex={state.speed === speed ? 0 : -1}
					onClick={() => runner.setSpeed(speed)}
					className={cn(
						"min-w-11 rounded-full px-3 font-mono text-sm transition-colors",
						state.speed === speed
							? "bg-text text-ground"
							: "text-text-soft hover:text-text"
					)}
				>
					{speed}×
				</button>
			))}
		</div>
	);
}

function Status({
	state,
	stage,
	names,
	bots,
}: {
	state: WatchState;
	stage: Stage;
	names: [string, string];
	bots: [BotId, BotId];
}) {
	const { thinking, reasoning, lastTrick, paused } = state;
	let text = "";
	if (thinking !== null) {
		const searched = progress(reasoning[thinking]);
		text =
			searched && searched.done < searched.total
				? m.watch_thinking_iterations({ bot: names[thinking], ...searched })
				: m.watch_thinking({ bot: names[thinking] });
	} else if (paused) text = m.watch_paused();
	if (lastTrick)
		text = m.watch_takes({ bot: names[lastTrick.winner], points: lastTrick.points });
	if (stage === "shuffle") text = m.watch_shuffling();
	if (stage === "deal") text = m.watch_dealing();
	// Whose robot stands by the words: the bot that takes the trick, or the one thinking.
	const seat = stage !== "play" ? null : lastTrick ? lastTrick.winner : thinking;
	return (
		<div className="mt-3 flex h-11 items-center lg:justify-center">
			<span className="sr-only" aria-live="polite">
				{thinking !== null && !lastTrick && stage === "play"
					? m.watch_thinking({ bot: names[thinking] })
					: text}
			</span>
			{text && (
				<span aria-hidden="true" className="flex min-w-0">
					<Chip
						avatar={
							seat === null ? undefined : (
								<BotAvatar bot={bots[seat]} className="size-6" />
							)
						}
						className="min-w-0"
					>
						<span className="truncate">{text}</span>
					</Chip>
				</span>
			)}
		</div>
	);
}
