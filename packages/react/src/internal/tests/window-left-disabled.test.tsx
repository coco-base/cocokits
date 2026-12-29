// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../autocomplete/tests/fixtures';
import { ChipList } from '../../chip-list';
import { Input } from '../../input';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';
import { must, nextFrame, nextTask } from './choice-fixtures';
import { rows as fieldRows, sources, tree, type Row, type Source } from './disabled-while-focused-fixtures';
import { loseFocusUnheard } from './focus-fixtures';

const onFocus = vi.fn();
const onBlur = vi.fn();

beforeEach(() => {
  stubTopLayer();
  onFocus.mockClear();
  onBlur.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows: readonly Row[] = [
  ...fieldRows,
  {
    name: 'RadioGroup',
    target: 'input',
    control: ({ disabled }) => (
      <RadioGroup disabled={disabled}>
        <Radio value="a">A</Radio>
      </RadioGroup>
    ),
  },
  {
    name: 'ToggleGroup',
    target: 'button',
    control: ({ disabled }) => (
      <ToggleGroup disabled={disabled}>
        <Toggle value="a">A</Toggle>
      </ToggleGroup>
    ),
  },
  {
    name: 'ChipList, remove button',
    target: '.cck-chip__remove',
    control: ({ disabled }) => <ChipList disabled={disabled} defaultValue={['a']} />,
  },
];
const table = rows.flatMap((row) => sources.map((source) => ({ ...row, source })));

const ui = (row: Row, source: Source, disabled: boolean): ReactElement => (
  <div onFocus={onFocus} onBlur={onBlur}>
    {tree(row, source, disabled)}
  </div>
);
const field = (): HTMLElement => screen.getByTestId('field');
const target = (row: Row): HTMLElement => must(field().querySelector<HTMLElement>(row.target));
const settle = (): Promise<void> =>
  act(async () => {
    await nextTask();
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
const setWindowFocus = (hasFocus: boolean): void => {
  vi.spyOn(document, 'hasFocus').mockReturnValue(hasFocus);
};
/** The window loses the focus: the element reports its blur, and stays the active element. */
const leaveWindow = (): void => {
  const active = must(document.activeElement);
  setWindowFocus(false);
  fireEvent.focusOut(active, { relatedTarget: null });
  expect(document.activeElement).toBe(active);
};
const returnToWindow = (): void => {
  setWindowFocus(true);
  fireEvent.focusIn(must(document.activeElement), { relatedTarget: null });
};
const expectVisits = (started: number, ended: number): void => {
  expect({ started: onFocus.mock.calls.length, ended: onBlur.mock.calls.length }).toEqual({ started, ended });
};

describe('a control that is disabled after the window lost the focus', () => {
  it.each(table)('$name, $source: the blur is reported once', async ({ source, ...row }) => {
    const { rerender } = render(ui(row, source, false));
    act(() => {
      target(row).focus();
    });
    leaveWindow();
    expectVisits(1, 1);
    // A render of the control that has nothing to do with the focus.
    rerender(ui(row, source, false));
    rerender(ui(row, source, true));
    loseFocusUnheard();
    await settle();
    expectVisits(1, 1);
    expect(document.querySelectorAll('[data-focused]')).toHaveLength(0);

    setWindowFocus(true);
    rerender(ui(row, source, false));
    await settle();
    act(() => {
      target(row).focus();
    });
    expectVisits(2, 1);
  });

  it.each(rows)('$name: a return to the window starts a visit that ends once', async (row) => {
    const { rerender } = render(ui(row, 'own prop', false));
    act(() => {
      target(row).focus();
    });
    leaveWindow();
    rerender(ui(row, 'own prop', false));
    returnToWindow();
    expectVisits(2, 1);
    rerender(ui(row, 'own prop', true));
    loseFocusUnheard();
    await settle();
    expectVisits(2, 2);
  });

  it.each(rows)('$name: disabled when the window is back, before its focus event', async (row) => {
    const { rerender } = render(ui(row, 'own prop', false));
    act(() => {
      target(row).focus();
    });
    leaveWindow();
    setWindowFocus(true);
    rerender(ui(row, 'own prop', true));
    loseFocusUnheard();
    await settle();
    expectVisits(1, 1);
  });
});

describe('a control that takes the focus while it mounts', () => {
  const row: Row = {
    name: 'Input',
    target: 'input',
    control: ({ disabled }) => <Input autoFocus disabled={disabled} />,
  };

  it('ends its visit once when it is disabled', async () => {
    const { rerender } = render(ui(row, 'own prop', false));
    expect(document.activeElement).toBe(target(row));
    rerender(ui(row, 'own prop', true));
    loseFocusUnheard();
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('has no visit to end in a window without the focus', async () => {
    // The browser sends no focus event there.
    const stop = (event: Event): void => {
      event.stopImmediatePropagation();
    };
    setWindowFocus(false);
    window.addEventListener('focusin', stop, true);
    const { rerender } = render(ui(row, 'own prop', false));
    window.removeEventListener('focusin', stop, true);
    expect(document.activeElement).toBe(target(row));
    rerender(ui(row, 'own prop', true));
    loseFocusUnheard();
    await settle();
    expectVisits(0, 0);
    expect(field().hasAttribute('data-touched')).toBe(false);
  });
});
