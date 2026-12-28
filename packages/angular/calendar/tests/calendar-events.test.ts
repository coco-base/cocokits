import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports } from '../index';
import { cell, header, heading } from './helpers';

const imports = [...CckCalendarImports];

/** Renders a calendar that writes the name of each event it emits into the returned list. */
async function renderWithLog(attributes = ''): Promise<string[]> {
  const log: string[] = [];
  await render(
    `<cck-calendar defaultFocusedValue="2026-12-05" ${attributes} aria-label="Date"
      (focusedValueChange)="log.push('focused date')" (viewChange)="log.push('view')"
      (valueChange)="log.push('value')" (valueChangeDetails)="log.push('details')" />`,
    { imports, componentProperties: { log } },
  );
  return log;
}

describe('Calendar order of events', () => {
  it('a click on another day reports focused date, then value', async () => {
    const user = userEvent.setup();
    const log = await renderWithLog();
    await user.click(cell('2026-12-10'));
    expect(log).toEqual(['focused date', 'value', 'details']);
  });

  it('a pick of a month in the month view reports focused date, then view', async () => {
    const user = userEvent.setup();
    const log = await renderWithLog('view="month"');
    await user.click(cell('2026-03-01'));
    expect(log).toEqual(['focused date', 'view']);
  });

  it('opening the already focused month reports no focused date', async () => {
    const user = userEvent.setup();
    const log = await renderWithLog('view="month"');
    await user.click(cell('2026-12-01'));
    expect(log).toEqual(['view']);
  });

  it('paging against max where the date does not move reports no focused date', async () => {
    const user = userEvent.setup();
    const log = await renderWithLog('max="2026-12-05"');
    cell('2026-12-05').focus();
    await user.keyboard('{PageDown}');
    await user.click(header('next-trigger'));
    expect(heading()).toBe('December 2026');
    expect(cell('2026-12-05').getAttribute('tabindex')).toBe('0');
    expect(log).toEqual([]);
  });

  it('with minView="month" one pick reports in the order focused date, value, and no view', async () => {
    const user = userEvent.setup();
    const log = await renderWithLog('minView="month"');
    await user.click(cell('2026-03-01'));
    expect(log).toEqual(['focused date', 'value', 'details']);
  });
});
