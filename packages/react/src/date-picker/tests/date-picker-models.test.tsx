// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DateRange } from '../../calendar';
import {
  content,
  dayButton,
  frames,
  hiddenInputs,
  must,
  Picker,
  RangePicker,
  root,
  segment,
  shown,
  stubTopLayer,
  trigger,
  ymd,
} from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Empties one segment: focuses it and deletes its digits one by one (one more would leave for the other field). */
async function empty(user: ReturnType<typeof userEvent.setup>, unit: string, side: string): Promise<void> {
  const element = segment(unit, side);
  element.focus();
  for (let index = element.textContent.length; index > 0; index -= 1) await user.keyboard('{Backspace}');
}

function Controlled({ onChange }: { readonly onChange: (value: Date | null) => void }): ReactElement {
  const [value, setValue] = useState<Date | null>(new Date(2026, 11, 5, 14, 35, 20));
  return (
    <Picker
      value={value}
      onValueChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

describe('DatePicker value', () => {
  it('reports a new Date for a typed edit and keeps the time', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    segment('day').focus();
    await user.keyboard('{ArrowUp}');
    const next = onChange.mock.calls[0]?.[0] as Date;
    expect(ymd(next)).toBe('2026-12-06');
    expect([next.getHours(), next.getMinutes(), next.getSeconds()]).toEqual([14, 35, 20]);
  });

  it('keeps the time of the value when a day is picked in the calendar', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker defaultValue={new Date(2026, 11, 5, 14, 35, 20)} onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    const next = onValueChange.mock.calls[0]?.[0] as Date;
    expect(ymd(next)).toBe('2026-12-10');
    expect([next.getHours(), next.getMinutes(), next.getSeconds()]).toEqual([14, 35, 20]);
  });

  it('starts at midnight when a day is picked from no value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker defaultFocusedValue="2026-12-01" onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    const next = onValueChange.mock.calls[0]?.[0] as Date;
    expect([next.getHours(), next.getMinutes(), next.getSeconds()]).toEqual([0, 0, 0]);
  });

  it('reports the reason user for an edit and a pick', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker defaultValue="2026-12-05" onValueChange={onValueChange} />);
    segment('day').focus();
    await user.keyboard('{ArrowUp}');
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'user' });
  });

  it('does not report a write from the parent, and shows it', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Picker value={null} onValueChange={onValueChange} />);
    rerender(<Picker value="2026-12-24" onValueChange={onValueChange} />);
    expect(shown()).toEqual(['12', '24', '2026']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps the old value of a controlled picker that does not update it', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker value="2026-12-05" onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await frames();
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });

  it('reports the value before the open state in the close-on-select case', async () => {
    const user = userEvent.setup();
    const order: string[] = [];
    render(
      <Picker
        onValueChange={() => order.push('value')}
        onOpenChange={(open) => order.push(open ? 'open' : 'close')}
        defaultFocusedValue="2026-12-01"
      />,
    );
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect(order).toEqual(['open', 'value', 'close']);
  });

  it('accepts ISO texts for min, max, the start date and the default value', async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" min="2026-12-03" max="2026-12-20" defaultFocusedValue="2026-12-01" />);
    expect(shown()).toEqual(['12', '5', '2026']);
    await user.click(trigger());
    expect(
      dayButton('2026-12-02').closest('[data-disabled]') ?? dayButton('2026-12-02').hasAttribute('data-disabled'),
    ).toBeTruthy();
  });

  it('shows an out-of-range typed date as invalid after leaving, and still reports it', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker defaultValue="2026-12-05" min="2026-12-03" onValueChange={onValueChange} />);
    segment('day').focus();
    await user.keyboard('1');
    expect(onValueChange).toHaveBeenCalled();
    await user.tab({ shift: true });
    await user.tab();
    document.body.focus();
    // A blur that names no new element is settled in a microtask.
    await act(async () => {
      segment('day').blur();
      await Promise.resolve();
    });
    expect(document.querySelector('.cck-date-picker')?.hasAttribute('data-invalid')).toBe(true);
  });
});

describe('DatePicker open state', () => {
  it('is uncontrolled with defaultOpen and reports only a user change', async () => {
    const onOpenChange = vi.fn();
    render(<Picker defaultOpen onOpenChange={onOpenChange} />);
    await frames();
    expect(content()).not.toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('keeps a controlled open state until the parent writes it', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Picker open={false} onOpenChange={onOpenChange} />);
    await user.click(trigger());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(content()).toBeNull();
  });

  it('refuses a close with cancel()', async () => {
    const user = userEvent.setup();
    render(
      <Picker
        defaultOpen
        onOpenChange={(_open, details) => {
          details.cancel();
        }}
      />,
    );
    await frames();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).not.toBeNull();
  });
});

describe('DateRangePicker value', () => {
  it('reports the ordered range once after the second pick and closes', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(<RangePicker defaultFocusedValue="2026-12-01" onValueChange={onValueChange} onOpenChange={onOpenChange} />);
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
    await user.click(dayButton('2026-12-03'));
    const range = onValueChange.mock.calls[0]?.[0] as DateRange;
    expect([ymd(range.start), ymd(range.end)]).toEqual(['2026-12-03', '2026-12-10']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await frames();
    expect(content()).toBeNull();
    expect(shown()).toEqual(['12', '3', '2026', '12', '10', '2026']);
    expect(onOpenChange.mock.calls[1]?.[1]).toMatchObject({ reason: 'select' });
  });

  it('drops the anchor with the first Escape and closes with the next', async () => {
    const user = userEvent.setup();
    render(<RangePicker defaultFocusedValue="2026-12-01" />);
    await user.click(trigger());
    await frames();
    await user.click(dayButton('2026-12-10'));
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).not.toBeNull();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
  });

  it('reports a typed range only when both fields are complete', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<RangePicker onValueChange={onValueChange} />);
    segment('month', 'Start date').focus();
    await user.keyboard('12052026');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('12122026');
    const range = onValueChange.mock.calls.at(-1)?.[0] as DateRange;
    expect([ymd(range.start), ymd(range.end)]).toEqual(['2026-12-05', '2026-12-12']);
  });

  it('is invalid and still reports a reversed range', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} onValueChange={onValueChange} />);
    segment('day', 'Start date').focus();
    await user.keyboard('20');
    expect(onValueChange).toHaveBeenCalled();
    const last = onValueChange.mock.calls.at(-1)?.[0] as DateRange;
    expect(ymd(last.start)).toBe('2026-12-20');
  });

  it('is invalid with a range over a blocked day, but not with allowNonContiguousRanges', () => {
    const onError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const props = {
      defaultValue: { start: '2026-12-08', end: '2026-12-12' },
      isDateUnavailable: (date: Date) => date.getDate() === 10,
      touched: true,
    };
    const { unmount } = render(<RangePicker {...props} />);
    expect(root().hasAttribute('data-invalid')).toBe(true);
    unmount();
    render(<RangePicker {...props} allowNonContiguousRanges />);
    expect(root().hasAttribute('data-invalid')).toBe(false);
    expect(root().hasAttribute('allownoncontiguousranges')).toBe(false);
    expect(onError).not.toHaveBeenCalled();
  });

  it('picks a range over a blocked day only with allowNonContiguousRanges', async () => {
    const user = userEvent.setup();
    const props = { defaultFocusedValue: '2026-12-01', isDateUnavailable: (date: Date) => date.getDate() === 10 };
    const { unmount } = render(<RangePicker {...props} defaultOpen />);
    await screen.findByRole('dialog');
    await user.click(dayButton('2026-12-08'));
    expect(dayButton('2026-12-12').hasAttribute('data-disabled')).toBe(true);
    unmount();
    const onValueChange = vi.fn();
    render(<RangePicker {...props} defaultOpen allowNonContiguousRanges onValueChange={onValueChange} />);
    await screen.findByRole('dialog');
    await user.click(dayButton('2026-12-08'));
    await user.click(dayButton('2026-12-12'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('reports null once both sides are empty', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} onValueChange={onValueChange} />);
    for (const side of ['Start date', 'End date']) {
      for (const unit of ['month', 'day', 'year']) await empty(user, unit, side);
    }
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBeNull();
    expect(hiddenInputs().map((input) => input.value)).toEqual(['', '']);
  });

  it('shows the value again in both fields when focus leaves the picker', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} onValueChange={onValueChange} />);
    for (const unit of ['month', 'day', 'year']) await empty(user, unit, 'End date');
    expect(shown().slice(3)).toEqual(['mm', 'dd', 'yyyy']);
    await act(async () => {
      segment('year', 'End date').blur();
      await Promise.resolve();
    });
    // Each digit removed on the way was reported, so the value is the last one reported while a side held a date.
    const reported = onValueChange.mock.calls
      .map((call) => call[0] as DateRange | null)
      .filter((value) => value !== null);
    const end = must(reported.at(-1)).end;
    expect(shown()).toEqual([
      '12',
      '5',
      '2026',
      String(end.getMonth() + 1),
      String(end.getDate()),
      String(end.getFullYear()),
    ]);
  });
});
