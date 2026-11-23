import type { ReactNode } from "react";

// The site's icons (DESIGN.md, "Icons"): drawn on a 24 px grid with a 1.75 px round line, in the colour of the
// text around them. Each is decorative: the control or the label beside it carries the name.

function Icon({
	children,
	size = 20,
	className,
}: {
	children: ReactNode;
	size?: number;
	className?: string;
}) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.75"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			className={className}
		>
			{children}
		</svg>
	);
}

type Props = { size?: number; className?: string };

/** Two crossed swords: a person challenges a bot. */
export const SwordsIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M14.5 17.5 4 7V4h3l10.5 10.5M13 19l6-6M16 16l4 4M19 21l2-2" />
		<path d="M9.5 17.5 4.9 12.9M14.5 6.5 17 4h3v3l-2.5 2.5M5 14l-1.5 1.5M11 19l-6-6M8 16l-4 4M5 21l-2-2" />
	</Icon>
);
export const EyeIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
		<circle cx="12" cy="12" r="2.75" />
	</Icon>
);
export const CheckIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M5 12.5l4.5 4.5L19 7.5" />
	</Icon>
);
export const CloseIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M6 6l12 12M18 6L6 18" />
	</Icon>
);
export const MenuIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M4 7h16M4 12h16M4 17h16" />
	</Icon>
);
export const ChevronDownIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M6 9l6 6 6-6" />
	</Icon>
);
export const ChevronLeftIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M15 6l-6 6 6 6" />
	</Icon>
);
export const ArrowRightIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M4 12h15M13 6l6 6-6 6" />
	</Icon>
);
export const ArrowUpRightIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M7 17 17 7M8.5 7H17v8.5" />
	</Icon>
);
export const PlayIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M7 4.5v15l12-7.5z" fill="currentColor" />
	</Icon>
);
export const PauseIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M8 5v14M16 5v14" strokeWidth="2.5" />
	</Icon>
);
/** A crown: the champion. */
export const CrownIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M3.5 8.5 7 17h10l3.5-8.5-5 3.5L12 6l-3.5 6z" />
		<path d="M7 20h10" />
	</Icon>
);
/** A flask: the Lab. */
export const FlaskIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M9.5 3h5M10.5 3v6.2L5 18.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5L13.5 9.2V3" />
		<path d="M7.5 15h9" />
	</Icon>
);
/** Two cards, one over the other. */
export const CardsIcon = (p: Props) => (
	<Icon {...p}>
		<rect x="3.5" y="6" width="10" height="14" rx="2" transform="rotate(-8 8.5 13)" />
		<path d="M11.5 5.2 16 4a2 2 0 0 1 2.4 1.4l2.3 8.7a2 2 0 0 1-1.4 2.4l-2.6.7" />
	</Icon>
);
export const BookIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
		<path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20" transform="translate(0 -2)" />
	</Icon>
);
export const SlidersIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
		<circle cx="16" cy="7" r="2" />
		<circle cx="10" cy="17" r="2" />
	</Icon>
);
export const SunIcon = (p: Props) => (
	<Icon {...p}>
		<circle cx="12" cy="12" r="4" />
		<path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
	</Icon>
);
export const MoonIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
	</Icon>
);
/** A screen: the theme follows the system. */
export const ScreenIcon = (p: Props) => (
	<Icon {...p}>
		<rect x="3" y="4.5" width="18" height="12" rx="2" />
		<path d="M8.5 20h7M12 16.5V20" />
	</Icon>
);
export const SoundIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
		<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
	</Icon>
);
/** The speaker crossed out: the sound is off. */
export const SoundOffIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
		<path d="M21 9.5l-5 5M16 9.5l5 5" />
	</Icon>
);
/** A die: a number at random. */
export const DiceIcon = (p: Props) => (
	<Icon {...p}>
		<rect x="4" y="4" width="16" height="16" rx="3.5" />
		<path
			d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"
			strokeWidth="2.5"
		/>
	</Icon>
);
/** A branching tree: a search. */
export const TreeIcon = (p: Props) => (
	<Icon {...p}>
		<circle cx="12" cy="5" r="2" />
		<circle cx="5.5" cy="18.5" r="2" />
		<circle cx="12" cy="18.5" r="2" />
		<circle cx="18.5" cy="18.5" r="2" />
		<path d="M12 7v9.5M11 6.7 6.3 16.7M13 6.7l4.7 10" />
	</Icon>
);
/** Nodes in layers: a network. */
export const NetworkIcon = (p: Props) => (
	<Icon {...p}>
		<circle cx="5" cy="7" r="1.8" />
		<circle cx="5" cy="17" r="1.8" />
		<circle cx="12" cy="5" r="1.8" />
		<circle cx="12" cy="12" r="1.8" />
		<circle cx="12" cy="19" r="1.8" />
		<circle cx="19" cy="12" r="1.8" />
		<path d="M6.7 7.5 10.3 11M6.7 6.5l3.6-1M6.7 16.5l3.6-3.6M6.7 17.5l3.6 1M13.7 5.6 17.5 11M13.8 12h3.4M13.7 18.4l3.8-5.3" />
	</Icon>
);
/** A list with ticks: a rule. */
export const RuleIcon = (p: Props) => (
	<Icon {...p}>
		<path d="M4 6.5l1.5 1.5L8 5.5M4 12.5l1.5 1.5L8 11.5M4 18.5l1.5 1.5L8 17.5M11.5 7H20M11.5 13H20M11.5 19H20" />
	</Icon>
);
/** A target: the exact result. */
export const TargetIcon = (p: Props) => (
	<Icon {...p}>
		<circle cx="12" cy="12" r="8.5" />
		<circle cx="12" cy="12" r="4.5" />
		<circle cx="12" cy="12" r="0.75" fill="currentColor" />
	</Icon>
);
/** GitHub's mark, for the link to the code. */
export const GithubIcon = ({ size = 20, className }: Props) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="currentColor"
		aria-hidden="true"
		className={className}
	>
		<path d="M12 2a10 10 0 0 0-3.16 19.49c.5 .09 .68-.22 .68-.48v-1.7c-2.78 .6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62 .07-.6 .07-.6 1 .07 1.53 1.03 1.53 1.03 .9 1.52 2.34 1.08 2.91 .83 .09-.65 .35-1.09 .63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09 .39-1.98 1.03-2.68-.1-.25-.45-1.27 .1-2.64 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02 .55 1.37 .2 2.39 .1 2.64 .64 .7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93 .36 .31 .68 .92 .68 1.85V21c0 .27 .18 .58 .69 .48A10 10 0 0 0 12 2z" />
	</svg>
);
