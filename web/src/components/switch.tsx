import { cn } from "@/lib/cn";

export function Switch({
	checked,
	onChange,
	labelledBy,
	className,
}: {
	checked: boolean;
	onChange: (checked: boolean) => void;
	labelledBy: string;
	className?: string;
}) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			aria-labelledby={labelledBy}
			onClick={() => onChange(!checked)}
			className={cn(
				// The switch is 32 px tall; the pseudo-element makes its touch target 44.
				"relative h-8 w-14 shrink-0 rounded-full transition-colors after:absolute after:-inset-1.5",
				checked ? "bg-data" : "bg-raised",
				className
			)}
		>
			<span
				className={cn(
					"bg-text absolute top-1 left-1 size-6 rounded-full transition-transform motion-reduce:transition-none",
					checked && "translate-x-6"
				)}
			/>
		</button>
	);
}
