// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimeField, type TimeFieldElement } from '../index';
import { Clock, group, hiddenInputs, hms, segment, shown, spinbuttons, types } from './fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('TimeField segments', () => {
  it('shows a day period for en-US and none for de-DE', () => {
    const { rerender } = render(<Clock />);
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(shown()).toEqual(['––', '––', 'AM']);
    rerender(<Clock locale="de-DE" />);
    expect(types()).toEqual(['hour', 'minute']);
  });

  it('adds the second with the granularity and drops the minute for the hour', () => {
    const { rerender } = render(<Clock locale="de-DE" granularity="second" />);
    expect(types()).toEqual(['hour', 'minute', 'second']);
    rerender(<Clock locale="de-DE" granularity="hour" />);
    expect(types()).toEqual(['hour']);
  });

  it('follows hourCycle over the locale', () => {
    const { rerender } = render(<Clock hourCycle={24} />);
    expect(types()).toEqual(['hour', 'minute']);
    rerender(<Clock locale="de-DE" hourCycle={12} />);
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
  });

  it('reads the hour with its day period in the value text', () => {
    render(<Clock defaultValue={new Date(2026, 11, 5, 14, 35)} />);
    expect(shown()).toEqual(['2', '35', 'PM']);
    expect(segment('hour').getAttribute('aria-valuetext')).toBe('2 PM');
    expect(segment('hour').getAttribute('aria-valuemax')).toBe('12');
    const period = segment('dayPeriod');
    expect(period.getAttribute('aria-valuemin')).toBe('0');
    expect(period.getAttribute('aria-valuemax')).toBe('1');
    expect(period.getAttribute('aria-valuenow')).toBe('1');
    expect(period.getAttribute('aria-valuetext')).toBe('PM');
    expect(period.hasAttribute('inputmode')).toBe(false);
  });

  it('gives every segment a unique id and the literals a counter', () => {
    render(<Clock id="t" granularity="second" locale="de-DE" />);
    const ids = [...group().children].filter((child) => child.tagName === 'SPAN').map((child) => child.id);
    expect(ids).toEqual(['t-hour', 't-literal-1', 't-minute', 't-literal-2', 't-second']);
  });
});

describe('TimeField typing and keys', () => {
  it('types a time and emits once the field is complete', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Clock onValueChange={onValueChange} />);
    await user.click(segment('hour'));
    await user.keyboard('0235');
    expect(shown()).toEqual(['2', '35', 'AM']);
    await user.keyboard('p');
    expect(shown()[2]).toBe('PM');
    expect(hms(onValueChange.mock.calls.at(-1)?.[0] as Date)).toBe('14:35:00');
    expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'user' });
  });

  it('sets AM on the first hour and toggles the day period with the arrows', async () => {
    const user = userEvent.setup();
    render(<Clock />);
    await user.click(segment('hour'));
    await user.keyboard('3');
    expect(shown()[2]).toBe('AM');
    await user.click(segment('dayPeriod'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[2]).toBe('PM');
    await user.keyboard('{Backspace}');
    expect(shown()[2]).toBe('AM');
    expect(segment('dayPeriod').hasAttribute('data-placeholder')).toBe(true);
  });

  it('seeds an empty hour with 12 in a 12-hour cycle and the minute with 0', async () => {
    const user = userEvent.setup();
    render(<Clock />);
    await user.click(segment('hour'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[0]).toBe('12');
    await user.click(segment('minute'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[1]).toBe('00');
  });

  it('steps the minute with a larger step on Page Up and wraps', async () => {
    const user = userEvent.setup();
    render(<Clock locale="de-DE" defaultValue={new Date(2026, 11, 5, 10, 50)} />);
    await user.click(segment('minute'));
    await user.keyboard('{PageUp}');
    expect(shown()).toEqual(['10', '05']);
    await user.keyboard('{End}');
    expect(shown()[1]).toBe('59');
  });
});

describe('TimeField value', () => {
  it('keeps the date and the hidden seconds', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Clock locale="de-DE" defaultValue={new Date(2026, 11, 5, 10, 20, 30)} onValueChange={onValueChange} />);
    await user.click(segment('minute'));
    await user.keyboard('45');
    const value = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect(value.getFullYear()).toBe(2026);
    expect(value.getDate()).toBe(5);
    expect(hms(value)).toBe('10:45:30');
  });

  it('builds from null on today', async () => {
    const user = userEvent.setup();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15, 8) });
    const onValueChange = vi.fn();
    render(<Clock locale="de-DE" onValueChange={onValueChange} />);
    await user.click(segment('hour'));
    await user.keyboard('1030');
    const value = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([2026, 5, 15]);
    expect(hms(value)).toBe('10:30:00');
  });

  it('counts a time outside min and max as invalid and takes a time of day for the limits', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <Clock
          locale="de-DE"
          defaultValue={new Date(2026, 11, 5, 10, 0)}
          min="09:00"
          max="17:00"
          onValueChange={onValueChange}
        />
        <button type="button">out</button>
      </>,
    );
    await user.click(segment('hour'));
    await user.keyboard('18');
    expect(hms(onValueChange.mock.calls.at(-1)?.[0] as Date)).toBe('18:00:00');
    await user.click(screen.getByRole('button'));
    expect(group().hasAttribute('data-invalid')).toBe(true);
  });

  it('emits nothing for a value written from outside', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Clock value={null} onValueChange={onValueChange} />);
    rerender(<Clock value={new Date(2026, 11, 5, 14, 35)} onValueChange={onValueChange} />);
    expect(shown()).toEqual(['2', '35', 'PM']);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('TimeField forms', () => {
  it('holds HH:mm, or HH:mm:ss with seconds, and an empty text for null', () => {
    const { rerender } = render(<Clock name="t" defaultValue={new Date(2026, 11, 5, 14, 35, 20)} />);
    expect(hiddenInputs()[0]?.value).toBe('14:35');
    rerender(<Clock name="t" granularity="second" defaultValue={new Date(2026, 11, 5, 14, 35, 20)} />);
    expect(hiddenInputs()[0]?.value).toBe('14:35:20');
    cleanup();
    render(<Clock name="t" />);
    expect(hiddenInputs()[0]?.value).toBe('');
  });

  it('is the last element child of the root', () => {
    render(<Clock name="t" />);
    expect(group().lastElementChild).toBe(hiddenInputs()[0]);
  });
});

describe('TimeField parts', () => {
  it('gives the ref the element with focus() and reset()', () => {
    const ref = createRef<TimeFieldElement>();
    render(<Clock ref={ref} />);
    act(() => {
      ref.current?.focus();
    });
    expect(document.activeElement).toBe(spinbuttons()[0]);
    expect(typeof ref.current?.reset).toBe('function');
  });

  it('renders a custom children function', () => {
    render(
      <TimeField.Root aria-label="Start" locale="de-DE" defaultValue={new Date(2026, 11, 5, 9, 5)}>
        {(part) => <TimeField.Segment segment={part} className="mine" />}
      </TimeField.Root>,
    );
    expect(document.querySelectorAll('.mine.cck-time-field__segment')).toHaveLength(3);
  });

  it('types the segment the children function gets', () => {
    render(
      <TimeField.Root aria-label="Start" locale="de-DE" defaultValue={new Date(2026, 11, 5, 9, 5)}>
        {(segment) => {
          // @ts-expect-error a segment has no field `nope`
          expect(segment.nope).toBeUndefined();
          return segment.text;
        }}
      </TimeField.Root>,
    );
    expect(group().textContent).toBe('09:05');
  });

  it('throws a named error for a Segment outside a Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <TimeField.Segment segment={{ id: 'x', type: 'hour', text: '1', isPlaceholder: false, isEditable: true }} />,
      ),
    ).toThrow('CocoKits: <TimeField.Segment> must be placed within <TimeField.Root>.');
  });
});
