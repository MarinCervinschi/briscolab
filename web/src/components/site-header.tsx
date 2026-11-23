import { useEffect, useRef, useState } from "react";

import { Link } from "@tanstack/react-router";

import { CloseIcon, MenuIcon, SlidersIcon } from "@/components/icons";
import { LanguageLink } from "@/components/language-link";
import { cn } from "@/lib/cn";
import { m } from "@/paraglide/messages";
import { localizeHref } from "@/paraglide/runtime";

/**
 * The site's top bar (DESIGN.md, "Desktop"): the wordmark, the glass "Arena / Regole / Lab" control with the current one as
 * the inverted pill, and on the right the settings and the language. On a phone they fold into a menu.
 */
export function SiteHeader({ current }: { current?: "arena" | "rules" | "lab" }) {
	const tab = (active: boolean) =>
		cn(
			"flex h-9 items-center rounded-full px-5 text-sm font-medium transition-colors",
			active ? "bg-text text-ground" : "text-text-soft hover:text-text"
		);
	return (
		<header className="relative flex items-center justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
			{/* The first stop of the Tab key: past the bar, to the page. Off screen until it has the focus. */}
			<a
				href="#main"
				className="bg-text text-ground absolute top-0 left-0 z-40 flex h-11 -translate-y-[300%] items-center rounded-full px-5 font-semibold focus:translate-y-0"
			>
				{m.nav_skip()}
			</a>
			<Link
				to="/"
				aria-label={m.nav_home()}
				className="inline-flex min-h-11 items-center justify-self-start text-xl font-bold tracking-tight"
			>
				Briscolab
			</Link>
			<nav
				aria-label={m.nav_label()}
				className="glass relative hidden rounded-full p-1 sm:flex"
			>
				<Link
					to="/arena"
					aria-current={current === "arena" ? "page" : undefined}
					className={tab(current === "arena")}
				>
					{m.nav_arena()}
				</Link>
				<Link
					to="/rules"
					aria-current={current === "rules" ? "page" : undefined}
					className={tab(current === "rules")}
				>
					{m.nav_rules()}
				</Link>
				{/* The Lab is another app on the same site: a full page load. */}
				<a
					href={localizeHref("/lab")}
					aria-current={current === "lab" ? "page" : undefined}
					className={tab(current === "lab")}
				>
					{m.nav_lab()}
				</a>
			</nav>
			<div className="hidden items-center gap-2 justify-self-end sm:flex">
				<Link
					to="/settings"
					aria-label={m.home_settings()}
					className="glass relative grid size-11 shrink-0 place-items-center rounded-full"
				>
					<SlidersIcon size={18} />
				</Link>
				<LanguageLink />
			</div>
			<PhoneMenu current={current} />
		</header>
	);
}

/** The phone's menu: a button that opens every destination in a glass panel. */
function PhoneMenu({ current }: { current?: "arena" | "rules" | "lab" }) {
	const [open, setOpen] = useState(false);
	const panel = useRef<HTMLDivElement>(null);
	const button = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== "Escape") return;
			setOpen(false);
			// The focus was inside the panel that just went away.
			button.current?.focus();
		};
		const onClick = (e: PointerEvent) => {
			if (!panel.current?.parentElement?.contains(e.target as Node)) setOpen(false);
		};
		window.addEventListener("keydown", onKey);
		window.addEventListener("pointerdown", onClick);
		return () => {
			window.removeEventListener("keydown", onKey);
			window.removeEventListener("pointerdown", onClick);
		};
	}, [open]);
	const item =
		"flex h-12 items-center rounded-2xl px-4 font-medium hover:bg-raised aria-[current=page]:bg-raised";
	return (
		<div className="sm:hidden">
			<button
				ref={button}
				type="button"
				aria-expanded={open}
				aria-controls="site-menu"
				aria-label={m.nav_menu()}
				onClick={() => setOpen(o => !o)}
				className="glass relative grid size-11 place-items-center rounded-full"
			>
				{open ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
			</button>
			{open && (
				<div
					ref={panel}
					id="site-menu"
					className="glass absolute top-14 right-0 left-0 z-30 flex flex-col gap-1 rounded-[24px] p-2"
				>
					<nav aria-label={m.nav_label()} className="flex flex-col gap-1">
						<Link
							to="/arena"
							aria-current={current === "arena" ? "page" : undefined}
							className={item}
							onClick={() => setOpen(false)}
						>
							{m.nav_arena()}
						</Link>
						<Link
							to="/rules"
							aria-current={current === "rules" ? "page" : undefined}
							className={item}
							onClick={() => setOpen(false)}
						>
							{m.nav_rules()}
						</Link>
						<a
							href={localizeHref("/lab")}
							aria-current={current === "lab" ? "page" : undefined}
							className={item}
						>
							{m.nav_lab()}
						</a>
						<Link to="/settings" className={item} onClick={() => setOpen(false)}>
							{m.home_settings()}
						</Link>
						<Link to="/credits" className={item} onClick={() => setOpen(false)}>
							{m.home_credits()}
						</Link>
					</nav>
					<div className="border-text/10 border-t px-2 pt-3 pb-1">
						<LanguageLink />
					</div>
				</div>
			)}
		</div>
	);
}
