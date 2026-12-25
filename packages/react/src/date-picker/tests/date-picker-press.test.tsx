// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { content, frames, must, Picker, RangePicker, root, segment, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const page = (picker: ReactElement, inField: boolean): ReactElement => (
  <>
    {inField ? (
      <FormField>
        <Label>Visit</Label>
        {picker}
      </FormField>
    ) : (
      picker
    )}
    <p>Empty page area</p>
  </>
);

const places = [
  { place: 'standalone', inField: false },
  { place: 'in a FormField', inField: true },
];
const element = (selector: string): HTMLElement => must(document.querySelector<HTMLElement>(selector));
const LITERAL = '.cck-date-picker__field > :not([role="spinbutton"])';

describe.each(places)('a press on the box of a picker, $place', ({ inField }) => {
  it.each([
    { kind: 'a Date picker', range: false, side: undefined, boxes: ['.cck-date-picker', LITERAL] },
    {
      kind: 'a range picker',
      range: true,
      side: 'Start date',
      boxes: ['.cck-date-picker', LITERAL, '.cck-date-picker__separator'],
    },
  ])('does not leave $kind', async ({ range, side, boxes }) => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    const picker = range ? (
      <RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-09' }} onBlur={onBlur} onFocus={onFocus} />
    ) : (
      <Picker defaultValue="2026-12-05" onBlur={onBlur} onFocus={onFocus} />
    );
    render(page(picker, inField));
    await user.click(segment('day', side));
    await user.keyboard('{Delete}');
    expect(segment('day', side).textContent).toBe('dd');
    for (const box of boxes) {
      await user.click(segment('day', side));
      await user.click(element(box));
      await frames();
      expect(document.activeElement).toBe(segment('month', side));
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(segment('day', side).textContent).toBe('dd');
    }
    expect(onBlur).not.toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalledOnce();
    await user.click(element('p'));
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it('keeps an emptied end side of a range', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(page(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-09' }} onBlur={onBlur} />, inField));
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
    await frames();
    expect(document.activeElement).toBe(segment('month', 'Start date'));
    expect(endTexts()).toEqual(empty);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onBlur).not.toHaveBeenCalled();
  });
});

describe('a press inside the popup', () => {
  it('outside a button leaves the focus in the popup', async () => {
    const user = userEvent.setup();
    render(page(<Picker defaultValue="2026-12-05" />, false));
    await user.click(trigger());
    await frames();
    const popup = must(content());
    await user.click(popup);
    await frames();
    expect(popup.contains(document.activeElement)).toBe(true);
  });
});
