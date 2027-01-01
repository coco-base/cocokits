// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { must, nextTask, strict } from '../../internal/tests/choice-fixtures';
import type { TimePickerOptionSelectedDetails, TimePickerRootProps } from '../index';
import { Picker, root, segment, stubTopLayer, trigger } from './fixtures';
import { at, outside, parts } from './harness';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** What the picker reported, in order. */
type Log = readonly [name: string, value: Date | boolean | null];

/** Renders a picker at 10:00 with the list from 9:00 to 11:00, in a form before a button that is outside it. */
function setup(props: Partial<TimePickerRootProps> = {}): { readonly user: UserEvent; readonly log: Log[] } {
  const log: Log[] = [];
  const ui: ReactElement = strict(
    <form>
      <Picker
        min="09:00"
        max="11:00"
        defaultValue={at(10, 0, 20)}
        onValueChange={(value) => log.push(['value', value])}
        onOpenChange={(open) => log.push(['open', open])}
        onOptionSelected={({ value }: TimePickerOptionSelectedDetails) => log.push(['optionSelected', value])}
        {...props}
      />
      <button type="button">Outside</button>
    </form>,
  );
  render(ui);
  return { user: userEvent.setup(), log };
}

const names = (log: readonly Log[]): string[] => log.map(([name]) => name);
const chosen = (log: readonly Log[]): Log[] => log.filter(([name]) => name === 'optionSelected');

/** Opens the list with the trigger and forgets the report of it. */
async function open(user: UserEvent, log: Log[]): Promise<void> {
  await user.click(trigger());
  expect(screen.queryByRole('listbox')).not.toBeNull();
  log.length = 0;
}

describe('TimePicker onOptionSelected', () => {
  it('reports another time as value change, open change and option, in that order', async () => {
    const { user, log } = setup();
    await open(user, log);
    await user.click(screen.getByRole('option', { name: '9:30 AM' }));
    expect(names(log)).toEqual(['value', 'open', 'optionSelected']);
    const [[, value], , [, option]] = log;
    expect(parts(option as Date)).toBe('5 9:30:20.0');
    expect(option).toEqual(value);
    expect(option).not.toBe(value);
  });

  it('reports the current time without a value change', async () => {
    const { user, log } = setup();
    await open(user, log);
    await user.click(screen.getByRole('option', { name: '10:00 AM' }));
    expect(log).toEqual([
      ['open', false],
      ['optionSelected', at(10, 0, 20)],
    ]);
  });

  it.each([
    { name: 'Enter', keys: '{Enter}' },
    { name: 'Space', keys: ' ' },
  ])('reports the highlighted option with $name', async ({ keys }) => {
    const { user, log } = setup();
    await open(user, log);
    await user.keyboard(`{ArrowDown}${keys}`);
    expect(chosen(log)).toEqual([['optionSelected', at(10, 30, 20)]]);
  });

  it.each<{ readonly name: string; readonly run: (user: UserEvent) => Promise<unknown>; readonly reports: string[] }>([
    { name: 'Escape', run: (user) => user.keyboard('{ArrowDown}{Escape}'), reports: ['open'] },
    { name: 'a blur', run: (user) => user.tab(), reports: ['open'] },
    { name: 'a press outside', run: (user) => user.click(outside()), reports: ['open'] },
    {
      name: 'typing',
      run: async (user) => {
        await user.click(segment('minute'));
        await user.keyboard('45');
      },
      reports: ['value', 'value'],
    },
    {
      name: 'a form reset',
      run: async (user) => {
        await user.click(segment('hour'));
        await user.keyboard('{ArrowUp}');
        await act(async () => {
          must(document.querySelector('form')).reset();
          await nextTask();
        });
      },
      reports: ['value', 'value'],
    },
  ])('reports nothing for $name', async ({ run, reports }) => {
    const { user, log } = setup();
    await open(user, log);
    await run(user);
    expect(names(log)).toEqual(reports);
  });

  it('comes once per choice, also when the parent cancels the close', async () => {
    const { user, log } = setup({
      open: true,
      onOpenChange: (_open, details) => {
        details.cancel();
      },
    });
    await user.click(screen.getByRole('option', { name: '9:30 AM' }));
    await user.click(screen.getByRole('option', { name: '9:30 AM' }));
    expect(chosen(log)).toEqual([
      ['optionSelected', at(9, 30, 20)],
      ['optionSelected', at(9, 30, 20)],
    ]);
  });

  it('calls the handler of the last render, and passes no unknown prop to the DOM', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const first = vi.fn();
    const last = vi.fn();
    const { rerender } = render(<Picker onOptionSelected={first} />);
    rerender(<Picker onOptionSelected={last} />);
    const user = userEvent.setup();
    await user.click(trigger());
    await user.keyboard('{Enter}');
    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledOnce();
    expect(root().getAttributeNames().join()).not.toMatch(/option/i);
    expect(error).not.toHaveBeenCalled();
  });
});
