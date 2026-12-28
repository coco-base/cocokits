// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTask, strict } from '../../internal/tests/choice-fixtures';
import type { TimePickerRootProps } from '../index';
import { activeText, Picker, root, segment, stubTopLayer, trigger } from './fixtures';

const NINE = [{ value: '09:00', label: 'Nine' }];
const EMPTY = [
  { name: 'an empty array', options: [] },
  { name: 'only an option without a time', options: [{ value: 'noon', label: 'Noon' }] },
];

describe('an open TimePicker list that loses its last option', () => {
  const onOpenChange = vi.fn<(open: boolean) => void>();
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  const reports = (): boolean[] => onOpenChange.mock.calls.map(([open]) => open);
  const list = (): HTMLElement | null => screen.queryByRole('listbox');
  const view = (options: TimePickerRootProps['options'], props: Partial<TimePickerRootProps> = {}): ReactElement =>
    strict(<Picker {...props} options={options} {...{ onOpenChange, onFocus, onBlur }} />);
  const expectClosed = (): void => {
    expect(list()).toBeNull();
    expect(root().dataset.state).toBe('closed');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  };

  beforeEach(() => {
    stubTopLayer();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (const spy of [onOpenChange, onFocus, onBlur]) spy.mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it.each(EMPTY)(
    'closes a bound open and opens it again with an option, with no report: $name',
    async ({ options }) => {
      const user = userEvent.setup();
      const { rerender } = render(view(NINE, { open: true }));
      expect(list()).not.toBeNull();
      rerender(view(options, { open: true }));
      expectClosed();
      rerender(view(NINE, { open: true }));
      expect(list()).not.toBeNull();
      expect(root().dataset.state).toBe('open');
      expect(activeText()).toBe('Nine');
      expect(reports()).toEqual([]);
      trigger().focus();
      await user.keyboard('{Escape}');
      expect(reports()).toEqual([false]);
    },
  );

  it('stays closed when the bound open is false again before it has an option', () => {
    const { rerender } = render(view(NINE, { open: true }));
    rerender(view([], { open: true }));
    rerender(view([], { open: false }));
    rerender(view(NINE, { open: false }));
    expectClosed();
    expect(reports()).toEqual([]);
  });

  it.each(
    EMPTY.flatMap((row) => [
      { ...row, how: 'the user opened', byUser: true, props: {} },
      { ...row, how: 'defaultOpen opened', byUser: false, props: { defaultOpen: true } },
    ]),
  )('closes one that $how, until the user opens it: $name', async ({ options, byUser, props }) => {
    const user = userEvent.setup();
    const { rerender } = render(view(NINE, props));
    if (byUser) await user.click(trigger());
    expect(list()).not.toBeNull();
    onOpenChange.mockClear();
    rerender(view(options, props));
    expectClosed();
    rerender(view(NINE, props));
    expectClosed();
    expect(reports()).toEqual([]);
    await user.click(trigger());
    expect(list()).not.toBeNull();
    expect(reports()).toEqual([true]);
  });

  it.each([
    { target: 'the trigger', find: trigger },
    { target: 'a segment', find: () => segment('minute') },
  ])('keeps the focus on $target, and the focus visit goes on', async ({ find }) => {
    const { rerender } = render(view(NINE, { defaultOpen: true }));
    act(() => {
      find().focus();
    });
    rerender(view([], { defaultOpen: true }));
    await act(nextTask);
    expectClosed();
    expect(document.activeElement).toBe(find());
    expect(root().hasAttribute('data-focused')).toBe(true);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onBlur).not.toHaveBeenCalled();
    expect(reports()).toEqual([]);
  });

  it('leaves the focus where the user went when a bound open opens it again', async () => {
    const user = userEvent.setup();
    const page = (options: TimePickerRootProps['options']): ReactElement => (
      <>
        {view(options, { open: true })}
        <button type="button">Next</button>
      </>
    );
    const { rerender } = render(page(NINE));
    act(() => {
      trigger().focus();
    });
    rerender(page([]));
    const next = screen.getByRole('button', { name: 'Next' });
    await user.click(next);
    await act(nextTask);
    expect(onBlur).toHaveBeenCalledOnce();
    rerender(page(NINE));
    await act(nextTask);
    expect(list()).not.toBeNull();
    expect(document.activeElement).toBe(next);
    expect(onFocus).toHaveBeenCalledOnce();
    expect(reports()).toEqual([]);
  });
});
