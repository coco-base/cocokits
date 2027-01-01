// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MouseEvent, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { FormField } from '../../form-field';
import { nextTask, strict } from '../../internal/tests/choice-fixtures';
import { loseFocusToPage, loseFocusUnheard, withUnheardBlur } from '../../internal/tests/focus-fixtures';
import { Label } from '../../label';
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

// A lock ends the visit with the blur that the browser sends. A removed segment ends it without one.
describe('data-focused of a TimePicker when the browser takes the focus', () => {
  type Source = 'own prop' | 'FormField' | 'fieldset';
  type Lock = 'disabled' | 'readOnly';
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  const targets = [
    { target: 'a segment', find: () => segment('minute') },
    { target: 'the trigger', find: trigger },
  ];
  const view = (source: Source, lock: Lock, locked: boolean): ReactElement =>
    strict(
      <fieldset disabled={source === 'fieldset' && locked}>
        <FormField label={<Label>Start</Label>} {...(source === 'FormField' && { [lock]: locked })}>
          <Picker
            defaultValue="2026-12-05T14:35"
            onFocus={onFocus}
            onBlur={onBlur}
            {...(source === 'own prop' && { [lock]: locked })}
          />
        </FormField>
      </fieldset>,
    );
  const focusedMarks = (): number => document.querySelectorAll('[data-focused]').length;
  const expectOnlyTheFactGone = (): void => {
    expect(focusedMarks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onFocus).toHaveBeenCalledOnce();
  };
  const expectLeftOnce = (): void => {
    expect(focusedMarks()).toBe(0);
    expect(onBlur).toHaveBeenCalledOnce();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(onFocus).toHaveBeenCalledOnce();
  };

  beforeEach(() => {
    onFocus.mockClear();
    onBlur.mockClear();
  });

  it.each(
    targets.flatMap((row) => (['own prop', 'FormField', 'fieldset'] as const).map((source) => ({ ...row, source }))),
  )(
    'goes from $target with a lock by the $source, and comes back with the next focus only',
    async ({ find, source }) => {
      const { rerender } = render(view(source, 'disabled', false));
      const lock = async (locked: boolean): Promise<void> => {
        rerender(view(source, 'disabled', locked));
        // The picker hears of its fieldset from a mutation observer.
        await act(nextTask);
      };
      focusOn(find());
      expect(focusedMarks()).toBeGreaterThan(0);
      await lock(true);
      expectOnlyTheFactGone();
      await loseFocusToPage();
      expect(document.activeElement).toBe(document.body);
      expectLeftOnce();
      await lock(false);
      expectLeftOnce();
      focusOn(find());
      expect(onFocus).toHaveBeenCalledTimes(2);
      expect(focusedMarks()).toBeGreaterThan(0);
    },
  );

  it('goes when the focused segment is removed', () => {
    const { rerender } = render(page({ granularity: 'second', onFocus, onBlur }));
    focusOn(segment('second'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    withUnheardBlur(() => {
      rerender(page({ granularity: 'minute', onFocus, onBlur }));
    });
    expect(document.activeElement).toBe(document.body);
    expectOnlyTheFactGone();
  });

  it.each(targets.flatMap((row) => (['own prop', 'FormField'] as const).map((source) => ({ ...row, source }))))(
    'stays with a read-only lock by the $source, from $target',
    async ({ target, find, source }) => {
      const { rerender } = render(view(source, 'readOnly', false));
      focusOn(find());
      rerender(view(source, 'readOnly', true));
      await act(nextTask);
      // Read only disables the trigger: its focus goes to the first segment.
      expect(document.activeElement).toBe(segment(target === 'the trigger' ? 'hour' : 'minute'));
      expect(root().hasAttribute('data-focused')).toBe(true);
      expect(onFocus).toHaveBeenCalledOnce();
      expect(onBlur).not.toHaveBeenCalled();
    },
  );
});

describe('a TimePicker in a shadow root', () => {
  let host: HTMLElement;
  let container: HTMLElement;
  const find = (selector: string): HTMLElement => must(container.querySelector<HTMLElement>(selector));

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    container = document.createElement('div');
    host.attachShadow({ mode: 'open' }).append(container);
  });
  afterEach(() => {
    host.remove();
  });

  // The document names the host of the shadow root as its focused element, not the trigger.
  it.each(['own prop', 'FormField'] as const)('moves the focus when its %s makes it read only', async (source) => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const view = (readOnly: boolean): ReactElement =>
      strict(
        <FormField label={<Label>Start</Label>} readOnly={source === 'FormField' && readOnly}>
          <Picker readOnly={source === 'own prop' && readOnly} onBlur={onBlur} />
        </FormField>,
      );
    const { rerender } = render(view(false), { container });
    await user.click(find('.cck-time-picker__trigger'));
    expect(deepActiveElement(document)).toBe(find('.cck-time-picker__trigger'));
    expect(find('.cck-time-picker').dataset.state).toBe('open');
    const focus = vi.spyOn(find('[role="spinbutton"]'), 'focus');
    rerender(view(true));
    await act(nextTask);
    expect(deepActiveElement(document)).toBe(find('[role="spinbutton"]'));
    // The segment is not editable: without the option it shows no focus after a press.
    expect(focus.mock.calls).toEqual([[{ focusVisible: true }]]);
    expect(find('.cck-time-picker').dataset.state).toBe('closed');
    expect(onBlur).not.toHaveBeenCalled();
    expect(find('.cck-time-picker').hasAttribute('data-touched')).toBe(false);
  });

  // The picker does not hear of the fieldset there, only the blur of its trigger tells it.
  it('keeps a bound open closed after the blur of a fieldset that becomes disabled', async () => {
    const onOpenChange = vi.fn();
    render(
      <fieldset>
        <Picker open onOpenChange={onOpenChange} />
      </fieldset>,
      { container },
    );
    focusOn(find('.cck-time-picker__trigger'));
    await act(async () => {
      (find('fieldset') as HTMLFieldSetElement).disabled = true;
      loseFocusUnheard();
      fireEvent.focusOut(find('.cck-time-picker__trigger'));
      await nextTask();
    });
    expect(find('.cck-time-picker').dataset.state).toBe('closed');
    expect(onOpenChange.mock.calls).toEqual([[false, expect.objectContaining({ reason: 'disabled', event: null })]]);
  });
});
