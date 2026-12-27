import { screen } from '@testing-library/angular';
import type { UserEvent } from '@testing-library/user-event';

export { stubOverlayApis } from './overlay-stubs';

/** The value, or a failed test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the value to exist.');
  return value;
}

/** The picker root element. */
export const root = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-date-picker'));
/** The trigger button. */
export const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Open calendar' });
/** The popup, or `null` while it is closed. */
export const content = (): HTMLElement | null => document.querySelector<HTMLElement>('.cck-date-picker__content');
export const spinbuttons = (): HTMLElement[] => screen.getAllByRole('spinbutton');
/** One segment by unit name, and by the side of a range picker. */
export const segment = (name: string, side?: string): HTMLElement =>
  screen.getByRole('spinbutton', { name: new RegExp(`^${name}${side === undefined ? '' : `, ${side}`}`, 'i') });
/** The shown texts of the editable segments only. */
export const shown = (): string[] => spinbuttons().map((element) => element.textContent);
export const hiddenInputs = (): HTMLInputElement[] => [
  ...document.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'),
];
export const ymd = (date: Date | null | undefined): string | null =>
  date === null || date === undefined
    ? null
    : `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
/** The texts of the month, the day and the year of the end field. */
export const endTexts = (): string[] => ['month', 'day', 'year'].map((unit) => segment(unit, 'end').textContent);
/**
 * Empties every segment of the end field, which shows 12/9/2026. That side of the draft is then empty, and only leaving
 * the picker puts it back. One press per digit, as one more would move to the segment before. The day goes first, so the
 * side is incomplete before the month loses a digit and no new value is reported.
 */
export async function emptyEnd(user: UserEvent): Promise<void> {
  for (const [unit, digits] of [
    ['day', 1],
    ['month', 2],
    ['year', 4],
  ] as const) {
    segment(unit, 'end').focus();
    await user.keyboard('{Backspace}'.repeat(digits));
  }
}

export const inField = (markup: string, attrs = ''): string => `<cck-form-field ${attrs}>${markup}</cck-form-field>`;
const date = new Date(2026, 11, 5);
const range = { start: date, end: new Date(2026, 11, 9) };
/** Both pickers, each standalone and in a Form field, with a value and the side of its first field. */
export const pickerCases = [
  { name: 'date', tag: 'cck-date-picker', value: date, side: undefined },
  { name: 'range', tag: 'cck-date-range-picker', value: range, side: 'start' },
].flatMap((picker) => [
  { ...picker, name: `${picker.name}, standalone`, inForm: false, wrap: (markup: string) => markup },
  { ...picker, name: `${picker.name} in a form field`, inForm: true, wrap: (markup: string) => inField(markup) },
]);
/** The day button of the open calendar by its date text, such as `'2026-12-10'`. */
export const dayButton = (iso: string): HTMLElement => {
  const [year, month, day] = iso.split('-').map(Number);
  const label = new Date(year, month - 1, day).getDate();
  const found = [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')].find(
    (element) => element.textContent.trim() === String(label) && element.dataset.outside === undefined,
  );
  return must(found);
};
/** Lets the frames of the open focus run. */
export const frames = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 50);
      });
    });
  });
