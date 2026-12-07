import { describe, expect, it } from 'vitest';
import type { TimePickerEvent, TimePickerProps, TimePickerState } from '../index';
import { createTimePickerKeyDown, createTimePickerSegmentKeyDown, timePickerKeymap } from '../time-picker-keyboard';
import { timePickerMeta } from '../index';
import { key, opened, picker, type KeyInit } from './fixtures';

/** 09:00 to 11:00 every 30 minutes; the first and the last are disabled, so the edges are 09:30 and 10:30. */
const props: Partial<TimePickerProps> = {
  locale: 'de-DE',
  min: '09:00',
  max: '11:00',
  optionConfig: ({ label }) => ({ disabled: label === '09:00' || label === '11:00' }),
};
const at = (time: string): string => `${time.replace(':', '-')}-00`;

interface Pressed {
  readonly sent: TimePickerEvent[];
  readonly prevented: boolean;
}

function press(state: TimePickerState, keyName: string, init: KeyInit = {}): Pressed {
  const sent: TimePickerEvent[] = [];
  const event = key(keyName, init);
  createTimePickerKeyDown(state, (sentEvent) => sent.push(sentEvent))(event);
  return { sent, prevented: event.defaultPrevented };
}

const describeSent = (sent: readonly TimePickerEvent[]): string =>
  sent
    .map((entry) => {
      if (entry.type === 'TRIGGER.OPEN') return `${entry.type} ${entry.initial}`;
      if (entry.type === 'LIST.MOVE') return `${entry.type} ${entry.key}`;
      if (entry.type === 'LIST.DISMISS') return `${entry.type} ${entry.reason}`;
      return entry.type;
    })
    .join();

describe('the trigger, closed', () => {
  const closed = picker(props, { highlighted: undefined });

  it.each<[string, KeyInit, string]>([
    ['ArrowDown', {}, 'TRIGGER.OPEN selected'],
    ['ArrowDown', { altKey: true }, 'TRIGGER.OPEN selected'],
    ['Enter', {}, 'TRIGGER.OPEN selected'],
    [' ', {}, 'TRIGGER.OPEN selected'],
    ['ArrowUp', {}, 'TRIGGER.OPEN first'],
    ['Home', {}, 'TRIGGER.OPEN first'],
    ['End', {}, 'TRIGGER.OPEN last'],
  ])('%s %j opens: %s, and prevents the default', (keyName, init, sent) => {
    const result = press(closed, keyName, init);
    expect(describeSent(result.sent)).toBe(sent);
    expect(result.prevented).toBe(true);
  });

  it.each<[string, KeyInit]>([
    ['ArrowUp', { altKey: true }],
    ['PageDown', {}],
    ['PageUp', {}],
    ['Escape', {}],
    ['Tab', {}],
    ['a', {}],
    ['1', {}],
    ['ArrowDown', { ctrlKey: true }],
    ['ArrowDown', { metaKey: true }],
    ['ArrowDown', { isComposing: true }],
    ['ArrowDown', { shiftKey: true }],
    ['Enter', { shiftKey: true }],
  ])('leaves %s %j alone', (keyName, init) => {
    expect(press(closed, keyName, init)).toEqual({ sent: [], prevented: false });
  });

  it('leaves a key that was already handled alone', () => {
    const sent: TimePickerEvent[] = [];
    const event = key('ArrowDown');
    event.preventDefault();
    createTimePickerKeyDown(closed, (sentEvent) => sent.push(sentEvent))(event);
    expect(sent).toEqual([]);
  });

  it.each<[string, Partial<TimePickerProps>]>([
    ['disabled', { disabled: true }],
    ['read only', { readOnly: true }],
  ])('handles no key while %s', (_name, extra) => {
    for (const keyName of ['ArrowDown', 'Enter', ' ', 'End']) {
      expect(press(picker({ ...props, ...extra }), keyName)).toEqual({ sent: [], prevented: false });
    }
  });
});

describe('the trigger, open, from the first and from the last option', () => {
  const from = (time: string): TimePickerState => opened(props, { highlighted: at(time) });

  it.each<[string, string, string, string]>([
    // [key, from, expected move, note]
    ['ArrowDown', '09:30', '10:00', 'next'],
    ['ArrowDown', '10:00', '10:30', 'next'],
    ['ArrowUp', '10:00', '09:30', 'previous'],
    ['Home', '10:30', '09:30', 'first enabled'],
    ['End', '09:30', '10:30', 'last enabled'],
    ['PageDown', '09:30', '10:30', '10 down stops at the last enabled'],
    ['PageUp', '10:30', '09:30', '10 up stops at the first enabled'],
  ])('%s from %s moves to %s (%s)', (keyName, start, target) => {
    const result = press(from(start), keyName);
    expect(describeSent(result.sent)).toBe(`LIST.MOVE ${at(target)}`);
    expect(result.prevented).toBe(true);
  });

  it.each<[string, string]>([
    ['ArrowUp', '09:30'],
    ['ArrowDown', '10:30'],
    ['Home', '09:30'],
    ['End', '10:30'],
    ['PageUp', '09:30'],
    ['PageDown', '10:30'],
  ])('%s at the end it points to sends nothing (no wrap, no disabled option) but prevents the default', (k, start) => {
    expect(press(from(start), k)).toEqual({ sent: [], prevented: true });
  });

  it('moves through 10 options per page', () => {
    const many = opened({ locale: 'de-DE', min: '00:00', max: '23:30' }, { highlighted: at('00:00') });
    expect(describeSent(press(many, 'PageDown').sent)).toBe(`LIST.MOVE ${at('05:00')}`);
    expect(describeSent(press({ ...many, highlighted: at('10:00') }, 'PageUp').sent)).toBe(`LIST.MOVE ${at('05:00')}`);
  });

  it.each<[string, KeyInit]>([
    ['Enter', {}],
    [' ', {}],
    ['ArrowUp', { altKey: true }],
  ])('%s %j chooses the highlighted option', (keyName, init) => {
    const result = press(from('10:00'), keyName, init);
    expect(describeSent(result.sent)).toBe('LIST.CHOOSE');
    expect(result.prevented).toBe(true);
  });

  it.each<[string, KeyInit]>([
    ['Tab', {}],
    ['Tab', { shiftKey: true }],
  ])('%s %j closes without choosing and leaves the default to the browser', (keyName, init) => {
    expect(press(from('10:00'), keyName, init)).toEqual({
      sent: [{ type: 'LIST.DISMISS', reason: 'blur', event: expect.anything() as Event }],
      prevented: false,
    });
  });

  it('Escape closes and prevents the default', () => {
    const result = press(from('10:00'), 'Escape');
    expect(describeSent(result.sent)).toBe('LIST.DISMISS escape');
    expect(result.prevented).toBe(true);
  });

  it.each<[string, KeyInit]>([
    ['ArrowDown', { altKey: true }],
    ['a', {}],
    ['Enter', { ctrlKey: true }],
  ])('leaves %s %j alone', (keyName, init) => {
    expect(press(from('10:00'), keyName, init)).toEqual({ sent: [], prevented: false });
  });
});

describe('the segments', () => {
  const hook = (state: TimePickerState, keyName: string, init: KeyInit = {}) => {
    const sent: TimePickerEvent[] = [];
    const event = key(keyName, init);
    const taken = createTimePickerSegmentKeyDown(state, (sentEvent) => sent.push(sentEvent))(event);
    return { taken, sent, prevented: event.defaultPrevented };
  };

  it.each<[string, boolean]>([
    ['closed', false],
    ['open', true],
  ])('Alt+ArrowDown takes the key, %s, and the unit gets none', (_name, isOpen) => {
    const state = isOpen ? opened(props) : picker(props);
    const result = hook(state, 'ArrowDown', { altKey: true });
    expect(result).toMatchObject({ taken: true, prevented: true });
    expect(describeSent(result.sent)).toBe('SEGMENT.OPEN');
  });

  it('Escape while open takes the key and closes', () => {
    const result = hook(opened(props), 'Escape');
    expect(result).toMatchObject({ taken: true, prevented: true });
    expect(describeSent(result.sent)).toBe('LIST.DISMISS escape');
  });

  it.each<[string, string, KeyInit, boolean]>([
    ['Escape while closed (a dialog around it closes)', 'Escape', {}, false],
    ['ArrowUp, closed', 'ArrowUp', {}, false],
    ['ArrowUp, open', 'ArrowUp', {}, true],
    ['ArrowDown, open', 'ArrowDown', {}, true],
    ['Tab, open', 'Tab', {}, true],
    ['a digit, open', '5', {}, true],
    ['Alt+ArrowUp, open', 'ArrowUp', { altKey: true }, true],
    ['Alt+ArrowDown with Ctrl', 'ArrowDown', { altKey: true, ctrlKey: true }, false],
    ['Alt+ArrowDown while composing', 'ArrowDown', { altKey: true, isComposing: true }, false],
  ])('leaves %s to the engine', (_name, keyName, init, isOpen) => {
    const result = hook(isOpen ? opened(props) : picker(props), keyName, init);
    expect(result).toEqual({ taken: false, sent: [], prevented: false });
  });

  it('does not open a read-only picker with Alt+ArrowDown', () => {
    expect(hook(picker({ ...props, readOnly: true }), 'ArrowDown', { altKey: true }).taken).toBe(false);
  });
});

describe('the keymap and the meta table agree', () => {
  const metaKeys = new Set(timePickerMeta.keyboard.map((row) => row.key));

  it('has a meta row for every row of the keymap', () => {
    for (const binding of timePickerKeymap) expect(metaKeys.has(binding.row), binding.row).toBe(true);
  });

  it('names the two segment keys in the meta', () => {
    expect(metaKeys.has('Alt+ArrowDown')).toBe(true);
    expect(timePickerMeta.keyboard.some((row) => row.key === 'Escape' && row.context === 'segment, list open')).toBe(
      true,
    );
  });
});
