// @vitest-environment jsdom
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activeText, must, segment, stubTopLayer, trigger } from './fixtures';
import {
  at,
  focused,
  listGone,
  listShown,
  openFromTrigger,
  outside,
  renderPicker,
  selectedText,
  type Host,
} from './harness';

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The list is 9:00 to 11:00 with 9:00 disabled, and the value is 10:00. */
const setup = (): Host =>
  renderPicker({
    value: at(10, 0),
    props: {
      optionConfig: (option) => ({ disabled: option.value.getHours() === 9 && option.value.getMinutes() === 0 }),
    },
  });

/** Fires one `keydown`; the result is whether the picker prevented it. */
const press = (element: Element, key: string, altKey = false): boolean => !fireEvent.keyDown(element, { key, altKey });

interface ClosedRow {
  readonly name: string;
  readonly key: string;
  readonly alt?: boolean;
  /** The active option after the key; `null` when the key leaves the list closed. */
  readonly active: string | null;
}

describe('TimePicker trigger keys while closed', () => {
  it.each<ClosedRow>([
    { name: 'ArrowDown', key: 'ArrowDown', active: '10:00 AM' },
    { name: 'Alt+ArrowDown', key: 'ArrowDown', alt: true, active: '10:00 AM' },
    { name: 'Enter', key: 'Enter', active: '10:00 AM' },
    { name: 'Space', key: ' ', active: '10:00 AM' },
    { name: 'ArrowUp', key: 'ArrowUp', active: '9:30 AM' },
    { name: 'Home', key: 'Home', active: '9:30 AM' },
    { name: 'End', key: 'End', active: '11:00 AM' },
    { name: 'PageDown', key: 'PageDown', active: null },
    { name: 'PageUp', key: 'PageUp', active: null },
    { name: 'Alt+ArrowUp', key: 'ArrowUp', alt: true, active: null },
    { name: 'Escape', key: 'Escape', active: null },
    { name: 'Tab', key: 'Tab', active: null },
    { name: 'a letter', key: 'a', active: null },
  ])('$name', async ({ key, alt, active }) => {
    const host = setup();
    trigger().focus();
    expect(press(trigger(), key, alt)).toBe(active !== null);
    expect(host.opened()).toBe(active !== null);
    if (active !== null) {
      await listShown();
      expect(activeText()).toBe(active);
    }
  });
});

interface OpenRow {
  readonly name: string;
  /** Keys that move the highlight before the key of the row; the list opens on 10:00. */
  readonly before?: string;
  readonly key: string;
  readonly alt?: boolean;
  readonly prevented: boolean;
  readonly open: boolean;
  /** The active option after the key, while open. */
  readonly active?: string;
  /** The minutes of day of the value after the key; 600 is the unchanged 10:00. */
  readonly value: number;
}

describe('TimePicker trigger keys while open', () => {
  const stays = { prevented: true, open: true, value: 600 };

  it.each<OpenRow>([
    { name: 'ArrowDown', key: 'ArrowDown', active: '10:30 AM', ...stays },
    { name: 'ArrowUp', key: 'ArrowUp', active: '9:30 AM', ...stays },
    { name: 'ArrowUp on the first enabled option', before: '{Home}', key: 'ArrowUp', active: '9:30 AM', ...stays },
    { name: 'ArrowDown on the last option', before: '{End}', key: 'ArrowDown', active: '11:00 AM', ...stays },
    { name: 'Home', key: 'Home', active: '9:30 AM', ...stays },
    { name: 'End', key: 'End', active: '11:00 AM', ...stays },
    { name: 'PageDown', key: 'PageDown', active: '11:00 AM', ...stays },
    { name: 'PageUp', key: 'PageUp', active: '9:30 AM', ...stays },
    { name: 'Enter', before: '{ArrowDown}', key: 'Enter', prevented: true, open: false, value: 630 },
    { name: 'Space', before: '{ArrowDown}', key: ' ', prevented: true, open: false, value: 630 },
    { name: 'Alt+ArrowUp', before: '{ArrowDown}', key: 'ArrowUp', alt: true, prevented: true, open: false, value: 630 },
    { name: 'Escape', before: '{ArrowDown}', key: 'Escape', prevented: true, open: false, value: 600 },
    { name: 'Tab', before: '{ArrowDown}', key: 'Tab', prevented: false, open: false, value: 600 },
    { name: 'a letter', key: 'a', active: '10:00 AM', ...stays, prevented: false },
  ])('$name', async ({ before, key, alt, prevented, open, active, value }) => {
    const host = setup();
    await openFromTrigger(host);
    if (before !== undefined) await host.user.keyboard(before);
    expect(press(trigger(), key, alt)).toBe(prevented);
    expect(host.opened()).toBe(open);
    const chosen = must(host.value());
    expect(chosen.getHours() * 60 + chosen.getMinutes()).toBe(value);
    if (active !== undefined) expect(activeText()).toBe(active);
  });
});

describe('TimePicker Alt+ArrowDown on a segment', () => {
  it.each([{ unit: 'hour' }, { unit: 'minute' }, { unit: 'dayPeriod' }])(
    'opens from $unit, focuses the trigger and leaves the unit',
    async ({ unit }) => {
      const host = setup();
      const text = segment(unit).textContent;
      segment(unit).focus();
      await host.user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await listShown();
      expect(focused()).toBe(trigger());
      expect(segment(unit).textContent).toBe(text);
      expect(activeText()).toBe('10:00 AM');
    },
  );
});

describe('TimePicker list opened from code', () => {
  const openFromCode = async (target: () => HTMLElement): Promise<Host> => {
    const host = setup();
    target().focus();
    host.setOpened(true);
    await listShown();
    expect(focused()).toBe(target());
    return host;
  };

  it('closes on Escape from a segment, and focus stays', async () => {
    const host = await openFromCode(() => segment('minute'));
    await host.user.keyboard('{Escape}');
    await listGone();
    expect(focused()).toBe(segment('minute'));
  });

  it('steps the unit on ArrowUp from a segment and stays open', async () => {
    const host = await openFromCode(() => segment('hour'));
    await host.user.keyboard('{ArrowUp}');
    expect(host.value()?.getHours()).toBe(11);
    expect(selectedText()).toBe('11:00 AM');
    expect(host.opened()).toBe(true);
  });

  it('moves the selection to a typed time', async () => {
    const host = await openFromCode(() => segment('minute'));
    await host.user.keyboard('30');
    await waitFor(() => {
      expect(selectedText()).toBe('10:30 AM');
    });
  });

  it.each([{ key: '{ArrowDown}' }, { key: '{End}' }])('ignores $key on an outside Button', async ({ key }) => {
    const host = await openFromCode(outside);
    const active = activeText();
    await host.user.keyboard(key);
    expect(host.opened()).toBe(true);
    expect(activeText()).toBe(active);
    expect(host.value()).toEqual(at(10, 0));
  });

  it('closes on Escape with focus on an outside Button', async () => {
    const host = await openFromCode(outside);
    await host.user.keyboard('{Escape}');
    await listGone();
    expect(focused()).toBe(outside());
  });
});

/** The stub of `scrollIntoView` that `stubTopLayer` installs. */
const scrolled = (): ((options?: unknown) => void) =>
  Reflect.get(Element.prototype, 'scrollIntoView') as (options?: unknown) => void;

describe('TimePicker highlight and value while open', () => {
  it('follows a typed time, so Enter on the trigger keeps it', async () => {
    const host = renderPicker({ value: at(9, 0) });
    await openFromTrigger(host);
    segment('hour').focus();
    await host.user.keyboard('930');
    expect(selectedText()).toBe('9:30 AM');
    expect(activeText()).toBe('9:30 AM');
    expect(vi.mocked(scrolled())).toHaveBeenLastCalledWith({ block: 'nearest' });
    trigger().focus();
    await host.user.keyboard('{Enter}');
    expect(parts9(host.value())).toBe('9:30');
    await listGone();
  });

  it('follows a value written from outside and scrolls to it', async () => {
    const host = renderPicker({ value: at(9, 0) });
    await openFromTrigger(host);
    const scroll = vi.mocked(scrolled());
    scroll.mockClear();
    host.setValue(at(11, 0));
    expect(activeText()).toBe('11:00 AM');
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
  });
});

const parts9 = (date: Date | null): string => `${String(must(date).getHours())}:${String(must(date).getMinutes())}`;
