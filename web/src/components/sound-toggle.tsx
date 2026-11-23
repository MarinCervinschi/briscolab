import { SoundIcon, SoundOffIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { updateSettings, useSettings } from "@/lib/settings";
import { m } from "@/paraglide/messages";

/** The sound setting at hand during a game: the same switch as in the settings. */
export function SoundToggle({ className }: { className?: string }) {
	const { sound } = useSettings();
	return (
		<button
			type="button"
			aria-pressed={sound}
			aria-label={sound ? m.sound_off() : m.sound_on()}
			onClick={() => updateSettings({ sound: !sound })}
			className={cn(
				"glass relative grid size-11 shrink-0 place-items-center rounded-full",
				!sound && "text-text-soft",
				className
			)}
		>
			{sound ? <SoundIcon /> : <SoundOffIcon />}
		</button>
	);
}
