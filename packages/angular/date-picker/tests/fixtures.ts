import { screen } from '@testing-library/angular';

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
