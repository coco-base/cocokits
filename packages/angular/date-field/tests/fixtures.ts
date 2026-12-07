/** The value, or a failed test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the value to exist.');
  return value;
}

/** The editable segment of a unit (read by `data-type`, because the unit names follow the locale). */
export const segment = (unit: string): HTMLElement =>
  must(document.querySelector<HTMLElement>(`[role="spinbutton"][data-type="${unit}"]`));

/** The text of every segment of a root, in order. */
export const texts = (root: Element): string[] => Array.from(root.children).map((child) => child.textContent);

export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
