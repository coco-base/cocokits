// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { day, example, heading, next, tabStop } from './fixtures';

afterEach(cleanup);

/** Mounts a calendar that writes the name of each event it emits into the returned list. */
function mountWithLog(props: Record<string, unknown> = {}): string[] {
  const log: string[] = [];
  mountView(() =>
    example({
      'onUpdate:focusedValue': () => log.push('focused date'),
      'onUpdate:view': () => log.push('view'),
      'onUpdate:modelValue': () => log.push('value'),
      ...props,
    }),
  );
  return log;
}

describe('Calendar order of events', () => {
  it('a click on another day reports focused date, then value', async () => {
    const log = mountWithLog();
    await userEvent.click(day('2026-12-10'));
    expect(log).toEqual(['focused date', 'value']);
  });

  it('a pick of a month in the month view reports focused date, then view', async () => {
    const log = mountWithLog({ defaultView: 'month' });
    await userEvent.click(day('2026-03-01'));
    expect(log).toEqual(['focused date', 'view']);
  });

  it('opening the already focused month reports no focused date', async () => {
    const log = mountWithLog({ defaultView: 'month' });
    await userEvent.click(day('2026-12-01'));
    expect(log).toEqual(['view']);
  });

  it('paging against max where the date does not move reports no focused date', async () => {
    const log = mountWithLog({ max: '2026-12-06' });
    day('2026-12-06').focus();
    await userEvent.keyboard('{PageDown}');
    await userEvent.click(next());
    expect(heading()).toBe('December 2026');
    expect(tabStop()?.getAttribute('data-value')).toBe('2026-12-06');
    expect(log).toEqual([]);
  });

  it('with minView="month" one pick reports in the order focused date, value, and no view', async () => {
    const log = mountWithLog({ minView: 'month' });
    await userEvent.click(day('2026-03-01'));
    expect(log).toEqual(['focused date', 'value']);
  });
});
