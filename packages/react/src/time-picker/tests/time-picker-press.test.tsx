// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MouseEvent, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { strict } from '../../internal/tests/choice-fixtures';
import type { TimePickerRootProps } from '../index';
import { must, Picker, root, segment, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const stop = (event: MouseEvent): void => {
  event.stopPropagation();
};
/** A picker in a parent that stops the press or not, and page text below it. */
const page = (props: Partial<TimePickerRootProps> = {}, stopped = false): ReactElement =>
  strict(
    <>
      <div onMouseDown={stopped ? stop : undefined}>
        <Picker defaultValue="2026-12-05T14:35:20" {...props} />
      </div>
      <p>Text below</p>
    </>,
  );
const element = (selector: string): HTMLElement => must(document.querySelector<HTMLElement>(selector));
const focusOn = (target: HTMLElement): void => {
  act(() => {
    target.focus();
  });
};

// A dispatched press moves no focus by itself, so the focus after it is the work of the picker.
describe('a press in the root of a TimePicker', () => {
  it.each([
    { target: 'the trigger', selector: '.cck-time-picker__trigger', from: 'nothing', stopped: false },
    { target: 'the trigger', selector: '.cck-time-picker__trigger', from: 'a segment', stopped: false },
    { target: 'the icon', selector: '.cck-time-picker__trigger *', from: 'nothing', stopped: false },
    { target: 'the icon', selector: '.cck-time-picker__trigger *', from: 'a segment', stopped: false },
    { target: 'the trigger', selector: '.cck-time-picker__trigger', from: 'a segment', stopped: true },
  ])(
    'on $target, from $from, focuses the trigger (a parent stops the press: $stopped)',
    ({ selector, from, stopped }) => {
      render(page({}, stopped));
      if (from === 'a segment') focusOn(segment('minute'));
      expect(fireEvent.mouseDown(element(selector))).toBe(false);
      expect(document.activeElement).toBe(trigger());
      expect(root().hasAttribute('data-touched')).toBe(false);
    },
  );

  it.each([
    { target: 'the padding', selector: '.cck-time-picker', from: 'trigger', stopped: false },
    { target: 'the padding', selector: '.cck-time-picker', from: 'segment', stopped: false },
    { target: 'a literal', selector: '[data-type="literal"]', from: 'trigger', stopped: false },
    { target: 'a literal', selector: '[data-type="literal"]', from: 'segment', stopped: false },
    { target: 'the padding', selector: '.cck-time-picker', from: 'segment', stopped: true },
  ])(
    'on $target, from the $from, focuses the first segment and keeps an open list open (a parent stops the press: $stopped)',
    async ({ selector, from, stopped }) => {
      const user = userEvent.setup();
      render(page({}, stopped));
      focusOn(from === 'trigger' ? trigger() : segment('minute'));
      await user.keyboard(from === 'trigger' ? '{Enter}' : '{Alt>}{ArrowDown}{/Alt}');
      expect(screen.queryByRole('listbox')).not.toBeNull();
      expect(fireEvent.mouseDown(element(selector))).toBe(false);
      expect(document.activeElement).toBe(segment('hour'));
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(screen.queryByRole('listbox')).not.toBeNull();
    },
  );

  it.each([
    { name: 'the picker is disabled', ui: page({ disabled: true }) },
    { name: 'the picker is in a draggable element', ui: <div draggable="true">{page()}</div> },
  ])('is left to the browser when $name', ({ ui }) => {
    render(ui);
    for (const selector of ['.cck-time-picker', '[data-type="literal"]', '.cck-time-picker__trigger']) {
      expect(fireEvent.mouseDown(element(selector))).toBe(true);
    }
    expect(document.activeElement).toBe(document.body);
  });
});

it('leaves a press on page text beside a TimePicker to the browser', () => {
  render(page());
  focusOn(segment('minute'));
  expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(true);
});

describe('the focus visits of a TimePicker', () => {
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  const view = (granularity: 'minute' | 'second'): ReactElement => page({ granularity, onFocus, onBlur });
  type Rerender = ReturnType<typeof render>['rerender'];

  beforeEach(() => {
    onFocus.mockClear();
    onBlur.mockClear();
  });

  // Each row starts with the focus on the second, and its one focus event.
  it.each<{
    readonly name: string;
    readonly run: (rerender: Rerender) => void | Promise<void>;
    readonly focus: number;
    readonly blur: number;
  }>([
    {
      name: 'a focusout that keeps the focus',
      run: async () => {
        // A blur that names no new element is settled in a microtask.
        await act(async () => {
          fireEvent.focusOut(segment('second'));
          await Promise.resolve();
        });
        fireEvent.focusIn(segment('second'));
      },
      focus: 1,
      blur: 0,
    },
    {
      name: 'a move to the trigger and back',
      run: () => {
        focusOn(trigger());
        focusOn(segment('second'));
      },
      focus: 1,
      blur: 0,
    },
    {
      name: 'opening the list and Escape',
      run: async () => {
        const user = userEvent.setup();
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
        expect(screen.queryByRole('listbox')).not.toBeNull();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('listbox')).toBeNull();
      },
      focus: 1,
      blur: 0,
    },
    {
      name: 'leaving',
      run: () =>
        act(async () => {
          segment('second').blur();
          await Promise.resolve();
        }),
      focus: 1,
      blur: 1,
    },
    {
      name: 'a removed segment, a next visit',
      run: (rerender) => {
        rerender(view('minute'));
        expect(document.activeElement).toBe(document.body);
        focusOn(segment('hour'));
      },
      focus: 2,
      blur: 0,
    },
  ])('$name: $focus focus, $blur blur', async ({ run, focus, blur }) => {
    const { rerender } = render(view('second'));
    focusOn(segment('second'));
    expect(onFocus).toHaveBeenCalledOnce();
    await run(rerender);
    expect(onFocus).toHaveBeenCalledTimes(focus);
    expect(onBlur).toHaveBeenCalledTimes(blur);
    expect(root().hasAttribute('data-touched')).toBe(blur > 0);
  });
});
