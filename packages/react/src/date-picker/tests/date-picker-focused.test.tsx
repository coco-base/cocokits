// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { strict } from '../../internal/tests/choice-fixtures';
import { loseFocusToPage, withUnheardBlur } from '../../internal/tests/focus-fixtures';
import { Label } from '../../label';
import { must, nextTask, Picker, RangePicker, root, segment, spinbuttons, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// A lock ends the visit with the blur that the browser sends. A removed segment ends it without one.
describe('data-focused of a picker when the browser takes the focus', () => {
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  const sources = ['own prop', 'FormField', 'fieldset'] as const;
  const day = { start: '2026-12-05', end: '2026-12-09' };
  const pickers = [
    { name: 'DatePicker', ui: (own: object) => <Picker defaultValue={day.start} {...{ onFocus, onBlur }} {...own} /> },
    {
      name: 'DateRangePicker',
      ui: (own: object) => <RangePicker defaultValue={day} {...{ onFocus, onBlur }} {...own} />,
    },
  ];
  type Row = (typeof pickers)[number] & { readonly source: (typeof sources)[number] };
  const tree = ({ ui, source }: Row, lock: 'disabled' | 'readOnly', locked: boolean): ReactElement =>
    strict(
      <fieldset disabled={source === 'fieldset' && locked}>
        <FormField label={<Label>Visit</Label>} {...(source === 'FormField' && { [lock]: locked })}>
          {ui(source === 'own prop' ? { [lock]: locked } : {})}
        </FormField>
      </fieldset>,
    );
  const lastSegment = (): HTMLElement => must(spinbuttons().at(-1));
  const focusOn = (target: HTMLElement): void => {
    act(() => {
      target.focus();
    });
  };
  const focusedMarks = (): number => document.querySelectorAll('[data-focused]').length;
  const expectOnlyTheFactGone = (): void => {
    expect(focusedMarks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onFocus).toHaveBeenCalledOnce();
  };
  const expectLeftOnce = (): void => {
    expect(document.activeElement).toBe(document.body);
    expect(focusedMarks()).toBe(0);
    expect(onBlur).toHaveBeenCalledOnce();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(onFocus).toHaveBeenCalledOnce();
  };

  beforeEach(() => {
    onFocus.mockClear();
    onBlur.mockClear();
  });

  it.each(pickers.flatMap((picker) => sources.map((source) => ({ ...picker, source }))))(
    '$name: goes with a lock by its $source, and comes back with the next focus only',
    async (row) => {
      const { rerender } = render(tree(row, 'disabled', false));
      focusOn(lastSegment());
      expect(focusedMarks()).toBeGreaterThan(0);
      rerender(tree(row, 'disabled', true));
      // The picker hears of its fieldset from a mutation observer.
      await act(nextTask);
      expectOnlyTheFactGone();
      await loseFocusToPage();
      expectLeftOnce();
      rerender(tree(row, 'disabled', false));
      await act(nextTask);
      expectLeftOnce();
      focusOn(lastSegment());
      expect(onFocus).toHaveBeenCalledTimes(2);
      expect(root().hasAttribute('data-focused')).toBe(true);
    },
  );

  it.each([
    { on: 'day', stays: false },
    { on: 'month', stays: true },
  ])('of a DatePicker that loses its day: focus on the $on, stays: $stays', ({ on, stays }) => {
    const { rerender } = render(<Picker onFocus={onFocus} onBlur={onBlur} />);
    focusOn(segment(on));
    withUnheardBlur(() => {
      rerender(<Picker onFocus={onFocus} onBlur={onBlur} minView="month" />);
    });
    if (!stays) {
      expect(document.activeElement).toBe(document.body);
      expectOnlyTheFactGone();
    }
    expect(root().hasAttribute('data-focused')).toBe(stays);
  });

  it.each(pickers)('$name: stays with a read-only lock, which keeps the focus', async (picker) => {
    for (const source of ['own prop', 'FormField'] as const) {
      const { rerender, unmount } = render(tree({ ...picker, source }, 'readOnly', false));
      focusOn(lastSegment());
      rerender(tree({ ...picker, source }, 'readOnly', true));
      await act(nextTask);
      expect(document.activeElement).toBe(lastSegment());
      expect(root().hasAttribute('data-focused')).toBe(true);
      unmount();
    }
  });
});
