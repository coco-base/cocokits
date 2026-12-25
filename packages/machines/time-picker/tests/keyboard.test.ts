import { describe, expect, it } from 'vitest';
import type { TimePickerEvent, TimePickerProps, TimePickerState } from '../index';
import { createTimePickerKeyDown, createTimePickerSegmentKeyDown, timePickerKeymap } from '../time-picker-keyboard';
import { timePickerMeta } from '../index';
import { key, opened, picker, pressKey, type KeyInit, type Outcome } from './fixtures';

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

  it.each<{ keyName: string; init: KeyInit; sent: string }>([
    { keyName: 'ArrowDown', init: {}, sent: 'TRIGGER.OPEN selected' },
    { keyName: 'ArrowDown', init: { altKey: true }, sent: 'TRIGGER.OPEN selected' },
    { keyName: 'Enter', init: {}, sent: 'TRIGGER.OPEN selected' },
    { keyName: ' ', init: {}, sent: 'TRIGGER.OPEN selected' },
    { keyName: 'ArrowUp', init: {}, sent: 'TRIGGER.OPEN first' },
    { keyName: 'Home', init: {}, sent: 'TRIGGER.OPEN first' },
    { keyName: 'End', init: {}, sent: 'TRIGGER.OPEN last' },
  ])('$keyName $init opens: $sent, and prevents the default', ({ keyName, init, sent }) => {
    const result = press(closed, keyName, init);
    expect(describeSent(result.sent)).toBe(sent);
    expect(result.prevented).toBe(true);
  });

  it.each<{ keyName: string; init: KeyInit }>([
    { keyName: 'ArrowUp', init: { altKey: true } },
    { keyName: 'PageDown', init: {} },
    { keyName: 'PageUp', init: {} },
    { keyName: 'Escape', init: {} },
    { keyName: 'Tab', init: {} },
    { keyName: 'a', init: {} },
    { keyName: '1', init: {} },
    { keyName: 'ArrowDown', init: { ctrlKey: true } },
    { keyName: 'ArrowDown', init: { metaKey: true } },
    { keyName: 'ArrowDown', init: { isComposing: true } },
    { keyName: 'ArrowDown', init: { shiftKey: true } },
    { keyName: 'Enter', init: { shiftKey: true } },
  ])('leaves $keyName $init alone', ({ keyName, init }) => {
    expect(press(closed, keyName, init)).toEqual({ sent: [], prevented: false });
  });

  it('leaves a key that was already handled alone', () => {
    const sent: TimePickerEvent[] = [];
    const event = key('ArrowDown');
    event.preventDefault();
    createTimePickerKeyDown(closed, (sentEvent) => sent.push(sentEvent))(event);
    expect(sent).toEqual([]);
  });

  it.each<{ by: string; extra: Partial<TimePickerProps> }>([
    { by: 'disabled', extra: { disabled: true } },
    { by: 'read only', extra: { readOnly: true } },
    { by: 'disabled by its Form field', extra: { field: { state: { disabled: true } } } },
    { by: 'read only by its Form field', extra: { field: { state: { readOnly: true } } } },
  ])('handles no key while $by', ({ extra }) => {
    const state = picker({ ...props, ...extra });
    for (const keyName of ['ArrowDown', 'Enter', ' ', 'ArrowUp', 'Home', 'End']) {
      expect(press(state, keyName), keyName).toEqual({ sent: [], prevented: false });
    }
    expect(press(state, 'ArrowDown', { altKey: true })).toEqual({ sent: [], prevented: false });
  });
});

describe('the trigger, open, from the first and from the last option', () => {
  const from = (time: string): TimePickerState => opened(props, { highlighted: at(time) });

  it.each<{ keyName: string; start: string; target: string; note: string }>([
    { keyName: 'ArrowDown', start: '09:30', target: '10:00', note: 'next' },
    { keyName: 'ArrowDown', start: '10:00', target: '10:30', note: 'next' },
    { keyName: 'ArrowUp', start: '10:00', target: '09:30', note: 'previous' },
    { keyName: 'Home', start: '10:30', target: '09:30', note: 'first enabled' },
    { keyName: 'End', start: '09:30', target: '10:30', note: 'last enabled' },
    { keyName: 'PageDown', start: '09:30', target: '10:30', note: '10 down stops at the last enabled' },
    { keyName: 'PageUp', start: '10:30', target: '09:30', note: '10 up stops at the first enabled' },
  ])('$keyName from $start moves to $target ($note)', ({ keyName, start, target }) => {
    const result = press(from(start), keyName);
    expect(describeSent(result.sent)).toBe(`LIST.MOVE ${at(target)}`);
    expect(result.prevented).toBe(true);
  });

  it.each<{ keyName: string; start: string }>([
    { keyName: 'ArrowUp', start: '09:30' },
    { keyName: 'ArrowDown', start: '10:30' },
    { keyName: 'Home', start: '09:30' },
    { keyName: 'End', start: '10:30' },
    { keyName: 'PageUp', start: '09:30' },
    { keyName: 'PageDown', start: '10:30' },
  ])('$keyName at the end it points to sends nothing (no wrap, no disabled option) but prevents the default', (row) => {
    const { keyName: k, start } = row;
    expect(press(from(start), k)).toEqual({ sent: [], prevented: true });
  });

  it('moves through 10 options per page', () => {
    const many = opened({ locale: 'de-DE', min: '00:00', max: '23:30' }, { highlighted: at('00:00') });
    expect(describeSent(press(many, 'PageDown').sent)).toBe(`LIST.MOVE ${at('05:00')}`);
    expect(describeSent(press({ ...many, highlighted: at('10:00') }, 'PageUp').sent)).toBe(`LIST.MOVE ${at('05:00')}`);
  });

  it.each<{ keyName: string; init: KeyInit }>([
    { keyName: 'Enter', init: {} },
    { keyName: ' ', init: {} },
    { keyName: 'ArrowUp', init: { altKey: true } },
  ])('$keyName $init chooses the highlighted option', ({ keyName, init }) => {
    const result = press(from('10:00'), keyName, init);
    expect(describeSent(result.sent)).toBe('LIST.CHOOSE');
    expect(result.prevented).toBe(true);
  });

  it.each<{ keyName: string; init: KeyInit }>([
    { keyName: 'Tab', init: {} },
    { keyName: 'Tab', init: { shiftKey: true } },
  ])('$keyName $init closes without choosing and leaves the default to the browser', ({ keyName, init }) => {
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

  it.each<{ keyName: string; init: KeyInit }>([
    { keyName: 'ArrowDown', init: { altKey: true } },
    { keyName: 'a', init: {} },
    { keyName: 'Enter', init: { ctrlKey: true } },
  ])('leaves $keyName $init alone', ({ keyName, init }) => {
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

  it.each<{ phase: string; isOpen: boolean }>([
    { phase: 'closed', isOpen: false },
    { phase: 'open', isOpen: true },
  ])('Alt+ArrowDown takes the key, $phase, and the unit gets none', ({ isOpen }) => {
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

  it.each<{ name: string; keyName: string; init: KeyInit; isOpen: boolean }>([
    { name: 'Escape while closed (a dialog around it closes)', keyName: 'Escape', init: {}, isOpen: false },
    { name: 'ArrowUp, closed', keyName: 'ArrowUp', init: {}, isOpen: false },
    { name: 'ArrowUp, open', keyName: 'ArrowUp', init: {}, isOpen: true },
    { name: 'ArrowDown, open', keyName: 'ArrowDown', init: {}, isOpen: true },
    { name: 'Tab, open', keyName: 'Tab', init: {}, isOpen: true },
    { name: 'a digit, open', keyName: '5', init: {}, isOpen: true },
    { name: 'Alt+ArrowUp, open', keyName: 'ArrowUp', init: { altKey: true }, isOpen: true },
    { name: 'Alt+ArrowDown with Ctrl', keyName: 'ArrowDown', init: { altKey: true, ctrlKey: true }, isOpen: false },
    {
      name: 'Alt+ArrowDown while composing',
      keyName: 'ArrowDown',
      init: { altKey: true, isComposing: true },
      isOpen: false,
    },
  ])('leaves $name to the engine', ({ keyName, init, isOpen }) => {
    const result = hook(isOpen ? opened(props) : picker(props), keyName, init);
    expect(result).toEqual({ taken: false, sent: [], prevented: false });
  });

  it.each<{ by: string; extra: Partial<TimePickerProps> }>([
    { by: 'read only', extra: { readOnly: true } },
    { by: 'disabled', extra: { disabled: true } },
    { by: 'read only by its Form field', extra: { field: { state: { readOnly: true } } } },
    { by: 'disabled by its Form field', extra: { field: { state: { disabled: true } } } },
  ])('does not open with Alt+ArrowDown while $by', ({ extra }) => {
    expect(hook(picker({ ...props, ...extra }), 'ArrowDown', { altKey: true })).toEqual({
      taken: false,
      sent: [],
      prevented: false,
    });
  });
});

/**
 * The Keyboard and close tables of the spec, one case per row: 09:00 and 11:00 are disabled, so the first option of
 * the list cannot be highlighted; `from` is the first or the last enabled option.
 */
describe('the Keyboard table: open, highlighted and defaultPrevented', () => {
  const first = '09:30';
  const last = '10:30';
  const closedAt = (time: string): TimePickerState => {
    const [hour = 0, minute = 0] = time.split(':').map(Number);
    return picker({ ...props, value: new Date(2026, 11, 5, hour, minute) });
  };
  const openAt = (time: string | undefined): TimePickerState =>
    opened(props, { highlighted: time === undefined ? undefined : at(time) });
  const opens = (time: string): Outcome => ({ open: true, highlighted: at(time), defaultPrevented: true });
  const moves = opens;
  const closes = (defaultPrevented: boolean): Outcome => ({ open: false, highlighted: undefined, defaultPrevented });

  it.each<{ keyName: string; init: KeyInit; from: string; to: string }>([
    { keyName: 'ArrowDown', init: {}, from: first, to: first },
    { keyName: 'ArrowDown', init: {}, from: last, to: last },
    { keyName: 'ArrowDown', init: { altKey: true }, from: first, to: first },
    { keyName: 'ArrowDown', init: { altKey: true }, from: last, to: last },
    { keyName: 'Enter', init: {}, from: first, to: first },
    { keyName: 'Enter', init: {}, from: last, to: last },
    { keyName: ' ', init: {}, from: first, to: first },
    { keyName: ' ', init: {}, from: last, to: last },
    { keyName: 'Enter', init: {}, from: '09:00', to: first },
    { keyName: 'ArrowUp', init: {}, from: first, to: first },
    { keyName: 'ArrowUp', init: {}, from: last, to: first },
    { keyName: 'Home', init: {}, from: first, to: first },
    { keyName: 'Home', init: {}, from: last, to: first },
    { keyName: 'End', init: {}, from: first, to: last },
    { keyName: 'End', init: {}, from: last, to: last },
  ])('closed: $keyName $init with the value $from opens on $to', ({ keyName, init, from, to }) => {
    expect(pressKey(closedAt(from), keyName, init)).toEqual(opens(to));
  });

  it.each<{ keyName: string; init: KeyInit; from: string; to: string }>([
    { keyName: 'ArrowDown', init: {}, from: first, to: '10:00' },
    { keyName: 'ArrowDown', init: {}, from: last, to: last },
    { keyName: 'ArrowUp', init: {}, from: first, to: first },
    { keyName: 'ArrowUp', init: {}, from: last, to: '10:00' },
    { keyName: 'Home', init: {}, from: first, to: first },
    { keyName: 'Home', init: {}, from: last, to: first },
    { keyName: 'End', init: {}, from: first, to: last },
    { keyName: 'End', init: {}, from: last, to: last },
    { keyName: 'PageDown', init: {}, from: first, to: last },
    { keyName: 'PageDown', init: {}, from: last, to: last },
    { keyName: 'PageUp', init: {}, from: first, to: first },
    { keyName: 'PageUp', init: {}, from: last, to: first },
  ])('open: $keyName from $from highlights $to', ({ keyName, init, from, to }) => {
    expect(pressKey(openAt(from), keyName, init)).toEqual(moves(to));
  });

  it.each<{ keyName: string; init: KeyInit; from: string | undefined; prevented: boolean }>([
    { keyName: 'Enter', init: {}, from: first, prevented: true },
    { keyName: 'Enter', init: {}, from: last, prevented: true },
    { keyName: ' ', init: {}, from: first, prevented: true },
    { keyName: ' ', init: {}, from: last, prevented: true },
    { keyName: 'ArrowUp', init: { altKey: true }, from: first, prevented: true },
    { keyName: 'ArrowUp', init: { altKey: true }, from: last, prevented: true },
    { keyName: 'Enter', init: {}, from: undefined, prevented: true },
    { keyName: ' ', init: {}, from: undefined, prevented: true },
    { keyName: 'Escape', init: {}, from: first, prevented: true },
    { keyName: 'Escape', init: {}, from: last, prevented: true },
    { keyName: 'Tab', init: {}, from: first, prevented: false },
    { keyName: 'Tab', init: {}, from: last, prevented: false },
    { keyName: 'Tab', init: { shiftKey: true }, from: first, prevented: false },
    { keyName: 'Tab', init: { shiftKey: true }, from: last, prevented: false },
  ])('open: $keyName $init with $from highlighted closes', ({ keyName, init, from, prevented }) => {
    expect(pressKey(openAt(from), keyName, init)).toEqual(closes(prevented));
  });

  it.each<{ keyName: string; init: KeyInit }>([
    { keyName: 'a', init: {} },
    { keyName: 'ArrowDown', init: { altKey: true } },
    { keyName: 'ArrowDown', init: { ctrlKey: true } },
    { keyName: 'Enter', init: { metaKey: true } },
    { keyName: 'Escape', init: { isComposing: true } },
  ])('open: $keyName $init is not handled', ({ keyName, init }) => {
    for (const from of [first, last]) {
      expect(pressKey(openAt(from), keyName, init)).toEqual({
        open: true,
        highlighted: at(from),
        defaultPrevented: false,
      });
    }
  });

  it('closed: Escape is left alone', () => {
    for (const from of [first, last]) {
      expect(pressKey(closedAt(from), 'Escape')).toEqual(closes(false));
    }
  });

  it.each<{ from: string }>([{ from: first }, { from: last }])(
    'a segment: Alt+ArrowDown with the value $from opens on it, and keeps the highlight while open',
    ({ from }) => {
      expect(pressKey(closedAt(from), 'ArrowDown', { altKey: true }, 'segment')).toEqual(opens(from));
      expect(pressKey(openAt(from), 'ArrowDown', { altKey: true }, 'segment')).toEqual(opens(from));
    },
  );

  it.each<{ from: string }>([{ from: first }, { from: last }])(
    "a segment, open with $from highlighted: Escape closes, every other key is the engine's",
    ({ from }) => {
      expect(pressKey(openAt(from), 'Escape', {}, 'segment')).toEqual(closes(true));
      for (const keyName of ['ArrowUp', 'ArrowDown', 'Tab', '5']) {
        expect(pressKey(openAt(from), keyName, {}, 'segment')).toEqual({
          open: true,
          highlighted: at(from),
          defaultPrevented: false,
        });
      }
    },
  );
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
