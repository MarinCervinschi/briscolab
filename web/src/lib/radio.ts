import type { KeyboardEvent } from "react";

/**
 * The arrow keys of a `role="radiogroup"` made of buttons: they move the focus to the next option and choose it, as
 * a native radio group does. Each option also takes `tabIndex={checked ? 0 : -1}`, so the Tab key stops once.
 */
export function onRadioKeys(event: KeyboardEvent<HTMLElement>) {
	const step =
		event.key === "ArrowRight" || event.key === "ArrowDown"
			? 1
			: event.key === "ArrowLeft" || event.key === "ArrowUp"
				? -1
				: 0;
	if (!step) return;
	const radios = [
		...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'),
	];
	const at = radios.indexOf(document.activeElement as HTMLElement);
	if (at < 0) return;
	event.preventDefault();
	const next = radios[(at + step + radios.length) % radios.length];
	next.focus();
	next.click();
}
