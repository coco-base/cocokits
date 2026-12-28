import { render, screen } from '@testing-library/angular';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTimePickerImports, type TimePickerOptionSelectedDetails } from '../index';
import { must, segment, stubOverlay, trigger } from './fixtures';
import { at, listShown, outside, parts } from './harness';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** What the picker reported, in order. */
type Log = [name: string, value: Date | boolean | null];

/** Renders a picker at 10:00 with the list from 9:00 to 11:00, in a form before a button that is outside it. */
async function setup(attributes = '', properties: Record<string, unknown> = {}) {
  const log: Log[] = [];
  const onSelected = (details: TimePickerOptionSelectedDetails): void => {
    expect(Object.keys(details)).toEqual(['value']);
    log.push(['optionSelected', details.value]);
  };
  const { fixture } = await render(
    `<form><cck-time-picker aria-label="Start" name="start" locale="en-US" min="09:00" max="11:00" [value]="v"
        (valueChange)="log.push(['value', $event])" (openedChange)="log.push(['open', $event])"
        (optionSelected)="onSelected($event)" ${attributes} />
      <button type="button">Outside</button></form>`,
    { imports: [...CckTimePickerImports], componentProperties: { v: at(10, 0, 20), log, onSelected, ...properties } },
  );
  const user = userEvent.setup();
  await user.click(trigger());
  await listShown();
  log.length = 0;
  return { log, user, fixture };
}

const names = (log: readonly Log[]): string[] => log.map(([name]) => name);

describe('Time picker optionSelected', () => {
  it('reports another time as value change, open change and option, in that order', async () => {
    const { user, log } = await setup();
    await user.click(screen.getByRole('option', { name: '9:30 AM' }));
    expect(names(log)).toEqual(['value', 'open', 'optionSelected']);
    const [[, value], , [, option]] = log;
    expect(parts(option as Date)).toBe('5 9:30:20.0');
    expect(option).toEqual(value);
    expect(option).not.toBe(value);
  });

  it('reports the current time without a value change', async () => {
    const { user, log } = await setup();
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
    const { user, log } = await setup();
    await user.keyboard(`{ArrowDown}${keys}`);
    expect(names(log)).toEqual(['value', 'open', 'optionSelected']);
    expect(log.at(-1)).toEqual(['optionSelected', at(10, 30, 20)]);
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
        must(document.querySelector('form')).reset();
        await new Promise((resolve) => setTimeout(resolve));
      },
      reports: ['value', 'value'],
    },
  ])('reports nothing for $name', async ({ run, reports }) => {
    const { user, log } = await setup();
    await run(user);
    expect(names(log)).toEqual(reports);
  });
});
