// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { mountView, must, picker, rangePicker, root, segment, settle, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const page = (control: VNode, inField: boolean): VNode[] => [
  inField ? h(FormField, null, { label: () => h(Label, null, () => 'Visit'), default: () => control }) : control,
  h('p', 'Empty page area'),
];

const places = [
  { place: 'standalone', inField: false },
  { place: 'in a FormField', inField: true },
];
const element = (selector: string): HTMLElement => must(document.querySelector<HTMLElement>(selector));
const LITERAL = '.cck-date-picker__field > :not([role="spinbutton"])';
const range = { start: '2026-12-05', end: '2026-12-09' };

describe.each(places)('a press on the box of a picker, $place', ({ inField }) => {
  it.each([
    { kind: 'a Date picker', isRange: false, side: undefined, boxes: ['.cck-date-picker', LITERAL] },
    {
      kind: 'a range picker',
      isRange: true,
      side: 'Start date',
      boxes: ['.cck-date-picker', LITERAL, '.cck-date-picker__separator'],
    },
  ])('does not leave $kind', async ({ isRange, side, boxes }) => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    const control = isRange
      ? (): VNode => rangePicker({ defaultValue: range, onBlur, onFocus })
      : (): VNode => picker({ defaultValue: '2026-12-05', onBlur, onFocus });
    mountView(() => page(control(), inField));
    await settle();
    await user.click(segment('day', side));
    await user.keyboard('{Delete}');
    expect(segment('day', side).textContent).toBe('dd');
    for (const box of boxes) {
      await user.click(segment('day', side));
      await user.click(element(box));
      await settle();
      expect(document.activeElement, box).toBe(segment('month', side));
      expect(root().hasAttribute('data-touched'), box).toBe(false);
      expect(segment('day', side).textContent, box).toBe('dd');
    }
    expect(onBlur).not.toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalledOnce();
    await user.click(element('p'));
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it('keeps an emptied end side of a range', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    mountView(() => page(rangePicker({ defaultValue: range, onBlur }), inField));
    await settle();
    // One press per digit of 12/9/2026: one more would move to the segment before.
    for (const [unit, digits] of [
      ['month', 2],
      ['day', 1],
      ['year', 4],
    ] as const) {
      await user.click(segment(unit, 'End date'));
      await user.keyboard('{Backspace}'.repeat(digits));
    }
    const empty = ['mm', 'dd', 'yyyy'];
    const endTexts = (): string[] => ['month', 'day', 'year'].map((unit) => segment(unit, 'End date').textContent);
    expect(endTexts()).toEqual(empty);
    await user.click(element('.cck-date-picker__separator'));
    await settle();
    expect(document.activeElement).toBe(segment('month', 'Start date'));
    expect(endTexts()).toEqual(empty);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onBlur).not.toHaveBeenCalled();
  });
});
