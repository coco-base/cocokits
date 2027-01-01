import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import { CckDatePickerImports, type DatePickerChangeReason, type DateRange } from '../index';
import { dayButton, frames, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports];
type Details = ReasonValueChangeEvent<Date | DateRange | null, DatePickerChangeReason>;

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  { tag: 'cck-date-picker', days: ['2026-12-10'], value: new Date(2026, 11, 10) },
  {
    tag: 'cck-date-range-picker',
    days: ['2026-12-10', '2026-12-12'],
    value: { start: new Date(2026, 11, 10), end: new Date(2026, 11, 12) },
  },
])('$tag: the event of a pick', ({ tag, days, value }) => {
  const last = days[days.length - 1];
  const open = async (): Promise<{ user: ReturnType<typeof userEvent.setup>; onChange: ReturnType<typeof vi.fn> }> => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<${tag} aria-label="Visit" locale="en-US" defaultFocusedValue="2026-12-05" (valueChangeDetails)="onChange($event)" />`,
      { imports, componentProperties: { onChange } },
    );
    await user.click(trigger());
    await frames();
    return { user, onChange };
  };
  const detailsOf = (onChange: ReturnType<typeof vi.fn>): Details => onChange.mock.calls[0][0] as Details;

  it('a click on a day reports the click event', async () => {
    const { user, onChange } = await open();
    const button = dayButton(last);
    for (const day of days) await user.click(dayButton(day));
    const { event, reason } = detailsOf(onChange);
    expect(event?.type).toBe('click');
    expect(event?.target).toBe(button);
    expect(reason).toBe('user');
  });

  it('Enter on the focused day reports the event behind it', async () => {
    const { user, onChange } = await open();
    const button = dayButton(last);
    for (const day of days) {
      dayButton(day).focus();
      await user.keyboard('{Enter}');
    }
    const { event } = detailsOf(onChange);
    // The browser turns the key into a click of the day button.
    expect(event?.type).toBe('click');
    expect(event?.target).toBe(button);
  });

  it('one pick reports the value once', async () => {
    const { user, onChange } = await open();
    for (const day of days) await user.click(dayButton(day));
    await frames();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(detailsOf(onChange).value).toEqual(value);
  });
});
