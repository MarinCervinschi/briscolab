import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * A label on glass (DESIGN.md, "Light and depth"): what is happening on a table, in the game's words. `tone`
 * lights a dot before it, blue for what a bot does and orange for what decides.
 */
export function Chip({
	tone,
	avatar,
	className,
	children,
}: {
	tone?: "data" | "signal";
	/** The robot it speaks of, before the words. */
	avatar?: ReactNode;
	className?: string;
	children: ReactNode;
}) {
	return (
		<span
			className={cn(
				"glass relative flex h-9 items-center gap-2 rounded-full pr-3.5 text-sm font-medium whitespace-nowrap",
				tone || !avatar ? "pl-3.5" : "pl-2.5",
				className
			)}
		>
			{tone && (
				<span
					className={cn(
						"size-2 shrink-0 rounded-full",
						tone === "data"
							? "bg-data shadow-[0_0_10px_var(--color-data)]"
							: "bg-signal shadow-[0_0_10px_var(--color-signal)]"
					)}
				/>
			)}
			{avatar}
			{children}
		</span>
	);
}
