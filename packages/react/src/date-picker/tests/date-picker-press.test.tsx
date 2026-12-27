// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MouseEvent, ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { DatePicker } from '../index';
import {
  content,
  frames,
  must,
  Picker,
  RangeParts,
  RangePicker,
  root,
  segment,
  spinbuttons,
  stubTopLayer,
  trigger,
} from './fixtures';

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

  it.each([
    { target: 'the separator', selector: '.cck-date-picker__separator' },
    { target: 'the trigger', selector: '.cck-date-picker__trigger' },
  ])('keeps an emptied end side of a range on a press on $target', async ({ selector }) => {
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
    await user.click(element(selector));
    await frames();
    if (selector.endsWith('separator')) expect(document.activeElement).toBe(segment('month', 'Start date'));
    else expect(content()).not.toBeNull();
    expect(endTexts()).toEqual(empty);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onBlur).not.toHaveBeenCalled();
  });
});

const stop = (event: MouseEvent): void => {
  event.stopPropagation();
};
const roots = [
  { name: 'a Date picker', Root: Picker, fields: <DatePicker.Field />, other: ['day'] },
  {
    name: 'a range picker',
    Root: RangePicker,
    fields: <RangeParts />,
    other: ['day', 'End date'],
  },
];
const focusOn = (target: HTMLElement): void => {
  act(() => {
    target.focus();
  });
};

// A dispatched press moves no focus by itself, as WebKit moves none to a pressed button.
describe.each(roots)('a dispatched press in the root of $name', ({ Root, fields, other }) => {
  it.each([
    { target: 'the trigger', pressed: undefined, stopped: false },
    { target: 'the trigger under a parent that stops the press', pressed: undefined, stopped: true },
    {
      target: 'a trigger that is no button element',
      pressed: (
        <DatePicker.Trigger nativeButton={false} render={<span data-testid="pressed" />}>
          Open
        </DatePicker.Trigger>
      ),
      stopped: false,
    },
    {
      target: 'a button of the author',
      pressed: (
        <button type="button" data-testid="pressed">
          Today
        </button>
      ),
      stopped: false,
    },
  ])('focuses $target and does not leave the picker', ({ pressed, stopped }) => {
    const onBlur = vi.fn();
    const parts: ReactNode = pressed && (
      <>
        {fields}
        {pressed}
      </>
    );
    render(
      <div onMouseDown={stopped ? stop : undefined}>
        <Root onBlur={onBlur}>{parts}</Root>
      </div>,
    );
    focusOn(segment(other[0], other[1]));
    const button = pressed ? screen.getByTestId('pressed') : trigger();
    expect(fireEvent.mouseDown(button)).toBe(false);
    expect(document.activeElement).toBe(button);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onBlur).not.toHaveBeenCalled();
  });

  it.each([
    {
      target: 'a link',
      props: {},
      pressed: (
        <a href="#top" data-testid="pressed">
          x
        </a>
      ),
    },
    { target: 'a checkbox', props: {}, pressed: <input type="checkbox" aria-label="x" data-testid="pressed" /> },
    { target: 'a disabled button', props: {}, pressed: <button disabled data-testid="pressed" /> },
    { target: 'the text of a disabled picker', props: { disabled: true }, pressed: <i data-testid="pressed">x</i> },
    {
      target: 'the trigger of a read-only picker',
      props: { readOnly: true },
      pressed: <DatePicker.Trigger data-testid="pressed" />,
    },
  ])('leaves $target to the browser', ({ props, pressed }) => {
    render(
      <Root {...props}>
        {fields}
        {pressed}
      </Root>,
    );
    expect(fireEvent.mouseDown(screen.getByTestId('pressed'))).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves a press alone that the author prevented', () => {
    render(
      <Root
        onMouseDown={(event) => {
          event.preventDefault();
        }}
      />,
    );
    fireEvent.mouseDown(root());
    fireEvent.mouseDown(trigger());
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves the padding and the trigger to the browser in a draggable element', () => {
    render(
      <div draggable="true">
        <Root />
      </div>,
    );
    expect(fireEvent.mouseDown(root())).toBe(true);
    expect(fireEvent.mouseDown(trigger())).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });
});

describe.each(roots)('a press in the root of $name', ({ Root }) => {
  it('focuses the first segment from the padding under a parent that stops the press', async () => {
    const user = userEvent.setup();
    render(
      <div onMouseDown={stop}>
        <Root />
      </div>,
    );
    await user.click(must(spinbuttons().at(-1)));
    await user.click(root());
    expect(document.activeElement).toBe(spinbuttons()[0]);
    expect(root().hasAttribute('data-touched')).toBe(false);
  });

  it('opens the popup from the trigger, and Escape returns the focus to it', async () => {
    const user = userEvent.setup();
    render(<Root />);
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });
});

it('focuses the first segment of the start date from a literal of the end date', async () => {
  const user = userEvent.setup();
  render(<RangePicker />);
  await user.click(segment('year', 'End date'));
  await user.click(must(document.querySelector<HTMLElement>('[data-position="end"] [data-type="literal"]')));
  expect(document.activeElement).toBe(segment('month', 'Start date'));
});
