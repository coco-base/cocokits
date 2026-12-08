/** The cell button of the Gregorian day `YYYY-MM-DD`, or the first day of a month or a year. Fails when it is not drawn. */
export function cell(iso: string, root: ParentNode = document): HTMLButtonElement {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>(`.cck-calendar__cell-trigger[data-value="${iso}"]`)];
  // A day of a neighbouring month is drawn twice in one grid set; the one of its own month comes first in `data-outside-month`.
  if (buttons.length === 0) throw new Error(`No cell for ${iso}.`);
  return buttons.find((button) => !button.hasAttribute('data-outside-month')) ?? buttons[0];
}

/** Same as {@link cell}, named for the day view. */
export const day = cell;

/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}

/** The button of a header part, by its class suffix. */
export function header(
  part: 'prev-trigger' | 'next-trigger' | 'view-trigger',
  root: ParentNode = document,
): HTMLButtonElement {
  return must(root.querySelector<HTMLButtonElement>(`button.cck-calendar__${part}`));
}

/** The text of the heading. */
export function heading(root: ParentNode = document): string {
  return must(root.querySelector('.cck-calendar__heading')).textContent;
}
