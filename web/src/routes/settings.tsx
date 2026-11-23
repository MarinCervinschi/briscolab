import type { ReactNode } from "react";

import { createFileRoute } from "@tanstack/react-router";

import { Atmosphere } from "@/components/atmosphere";
import { CardBack } from "@/components/game/card";
import { MoonIcon, ScreenIcon, SoundIcon, SunIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Switch } from "@/components/switch";
import { cn } from "@/lib/cn";
import { onRadioKeys } from "@/lib/radio";
import {
	BACK_STYLES,
	DRAWINGS,
	type Settings as SettingsShape,
	THEMES,
	updateSettings,
	useSettings,
} from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { pageTitle } from "@/lib/title";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/settings")({
	head: () => ({ meta: [{ title: pageTitle(m.settings_title()) }] }),
	// The choices live in this browser, so the page renders there.
	ssr: false,
	component: Settings,
});

const DRAWING_NAMES: Record<SettingsShape["drawing"], () => string> = {
	tree: m.drawing_tree,
	montecarlo: m.drawing_montecarlo,
	net: m.drawing_net,
};
const STYLE_NAMES: Record<SettingsShape["backStyle"], () => string> = {
	tavola: m.style_tavola,
	quaderno: m.style_quaderno,
	vetrino: m.style_vetrino,
};
const THEMES_SHOWN: Record<
	SettingsShape["theme"],
	{ name: () => string; icon: ReactNode }
> = {
	system: { name: m.theme_system, icon: <ScreenIcon size={18} /> },
	light: { name: m.theme_light, icon: <SunIcon size={18} /> },
	dark: { name: m.theme_dark, icon: <MoonIcon size={18} /> },
};

/**
 * The settings (DESIGN.md, "Screens"): the chosen card back shown large on one side, and on the other the choices
 * that make it, the theme and the sound. Every choice applies at once and stays in this browser.
 */
function Settings() {
	const settings = useSettings();
	return (
		<div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-10 px-4 py-6 sm:px-8">
			<Atmosphere tone="data" />
			<SiteHeader />
			<main
				id="main"
				tabIndex={-1}
				className="flex flex-col gap-[inherit] focus:outline-none"
			>
				<div className="flex flex-col gap-3 pt-2 sm:pt-6">
					<h1 className="rise-in text-[clamp(2.5rem,6vw,4.25rem)] leading-none font-bold tracking-[-0.045em]">
						{m.settings_title()}
					</h1>
					<p
						className="rise-in text-text-soft text-lg"
						style={{ "--rise": 1 } as React.CSSProperties}
					>
						{m.settings_note()}
					</p>
				</div>

				<div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
					{/* The back as chosen, on three cards held like a hand. */}
					<section
						data-spot=""
						aria-live="polite"
						className="rise-in panel flex flex-col items-center gap-8 overflow-hidden rounded-[32px] px-6 pt-12 pb-8 lg:sticky lg:top-6"
						style={{ "--rise": 2 } as React.CSSProperties}
					>
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_38%,color-mix(in_oklab,var(--color-data)_30%,transparent),transparent_75%)]"
						/>
						{/* The fan takes its size from the panel, so its outer cards are never cut by the panel's edge. */}
						<div
							aria-hidden="true"
							className="[container-type:inline-size] flex w-full justify-center [--w:min(9.75rem,100cqw/2.9)]"
						>
							{[-1, 0, 1].map(i => (
								<CardBack
									key={i}
									className={cn(
										"card-lit h-[calc(var(--w)*1.64)] w-(--w) transition-[translate,rotate] duration-300",
										i !== 0 && "mx-[calc(var(--w)*-0.25)]",
										i === 0 && "z-10 -translate-y-3"
									)}
									style={{ rotate: `${i * 9}deg` }}
								/>
							))}
						</div>
						<div className="flex flex-col gap-1.5 text-center">
							<p className="text-lg font-semibold">
								{m.settings_preview({
									drawing: DRAWING_NAMES[settings.drawing](),
									style: STYLE_NAMES[settings.backStyle](),
								})}
							</p>
							<p className="text-text-soft text-[15px] leading-relaxed">
								{m.settings_preview_note()}
							</p>
						</div>
					</section>

					<div className="flex flex-col gap-6">
						<Group title={m.settings_back()} order={3}>
							<Choices
								label={m.settings_drawing()}
								options={DRAWINGS}
								value={settings.drawing}
								onChange={drawing => updateSettings({ drawing })}
								name={drawing => DRAWING_NAMES[drawing]()}
								picture={drawing => <CardBack drawing={drawing} className={THUMB} />}
							/>
							<Choices
								label={m.settings_style()}
								options={BACK_STYLES}
								value={settings.backStyle}
								onChange={backStyle => updateSettings({ backStyle })}
								name={backStyle => STYLE_NAMES[backStyle]()}
								picture={backStyle => (
									<CardBack backStyle={backStyle} className={THUMB} />
								)}
							/>
						</Group>

						<Group title={m.settings_theme()} order={4}>
							<div
								role="radiogroup"
								aria-label={m.settings_theme()}
								onKeyDown={onRadioKeys}
								className="bg-ground/60 grid grid-cols-3 rounded-[26px] p-1 min-[400px]:rounded-full"
							>
								{THEMES.map(theme => (
									<button
										key={theme}
										type="button"
										role="radio"
										aria-checked={settings.theme === theme}
										tabIndex={settings.theme === theme ? 0 : -1}
										onClick={() => updateSettings({ theme })}
										className={cn(
											// On a narrow phone the icon stands over its name, so no name is cut.
											"flex h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-[22px] px-2 text-sm font-medium transition-colors min-[400px]:h-11 min-[400px]:flex-row min-[400px]:gap-2 min-[400px]:rounded-full",
											settings.theme === theme
												? "bg-text text-ground"
												: "text-text-soft hover:text-text"
										)}
									>
										{THEMES_SHOWN[theme].icon}
										<span className="whitespace-nowrap">
											{THEMES_SHOWN[theme].name()}
										</span>
									</button>
								))}
							</div>
						</Group>

						<Group
							title={m.settings_sound()}
							titleId="sound"
							order={5}
							icon={<SoundIcon />}
						>
							<div className="flex items-start justify-between gap-6">
								<p className="text-text-soft max-w-xl leading-relaxed">
									{m.settings_sound_body()}
								</p>
								<Switch
									checked={settings.sound}
									onChange={sound => {
										updateSettings({ sound });
										// The sound itself answers: on is heard at once.
										if (sound) playSound("play");
									}}
									labelledBy="sound"
									className="mt-1"
								/>
							</div>
						</Group>
					</div>
				</div>
			</main>
			<div className="mt-auto pt-8">
				<SiteFooter />
			</div>
		</div>
	);
}

const THUMB = "h-[6.4rem] w-[3.9rem] rounded-[8px]";

/** One group of settings on its panel. */
function Group({
	title,
	titleId,
	order,
	icon,
	children,
}: {
	title: string;
	titleId?: string;
	/** Its place in the page's entrance. */
	order: number;
	icon?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section
			data-spot=""
			className="rise-in panel flex flex-col gap-5 rounded-[28px] p-5 sm:p-7"
			style={{ "--rise": order } as React.CSSProperties}
		>
			<h2 id={titleId} className="flex items-center gap-2.5 text-xl font-semibold">
				{icon && <span className="text-data">{icon}</span>}
				{title}
			</h2>
			{children}
		</section>
	);
}

/** Pictured options, one of which is chosen. */
function Choices<T extends string>({
	label,
	options,
	value,
	onChange,
	name,
	picture,
}: {
	label: string;
	options: readonly T[];
	value: T;
	onChange: (value: T) => void;
	name: (option: T) => string;
	picture: (option: T) => ReactNode;
}) {
	return (
		<div className="flex flex-col gap-3">
			<span className="text-text-soft text-sm">{label}</span>
			<div
				role="radiogroup"
				aria-label={label}
				onKeyDown={onRadioKeys}
				className="grid grid-cols-3 gap-2 sm:gap-3"
			>
				{options.map(option => (
					<button
						key={option}
						type="button"
						role="radio"
						aria-checked={value === option}
						tabIndex={value === option ? 0 : -1}
						onClick={() => onChange(option)}
						className={cn(
							"flex min-w-0 flex-col items-center gap-2.5 rounded-2xl px-1 py-3 text-sm font-medium transition-[background-color,box-shadow,color]",
							value === option
								? "bg-raised text-text ring-text shadow-(--glow-data) ring-2 ring-inset"
								: "text-text-soft hover:bg-raised/60 hover:text-text"
						)}
					>
						{picture(option)}
						<span className="w-full px-1 text-center leading-tight text-balance">
							{name(option)}
						</span>
					</button>
				))}
			</div>
		</div>
	);
}
