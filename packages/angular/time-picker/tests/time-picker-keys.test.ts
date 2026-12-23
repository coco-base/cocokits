import { fireEvent, screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activeText, segment, stubOverlay, trigger } from './fixtures';
import { at, listGone, listShown, openFromTrigger, outside, renderPicker, selectedText, type Picker } from './harness';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** The list is 9:00 to 11:00 with 9:00 disabled, and the value is 10:00. */
const setup = (): Promise<Picker> =>
  renderPicker((host) => {
    host.value.set(at(10, 0));
    host.optionConfig.set((option) => ({ disabled: option.value.getHours() === 9 && option.value.getMinutes() === 0 }));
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

describe('Time picker trigger keys while closed', () => {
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
    const picker = await setup();
    trigger().focus();
    const prevented = press(trigger(), key, alt);
    await picker.fixture.whenStable();
    expect(prevented).toBe(active !== null);
    expect(picker.host.opened()).toBe(active !== null);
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

describe('Time picker trigger keys while open', () => {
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
    const picker = await setup();
    await openFromTrigger(picker);
    if (before !== undefined) await picker.user.keyboard(before);
    expect(press(trigger(), key, alt)).toBe(prevented);
    await picker.fixture.whenStable();
    expect(picker.host.opened()).toBe(open);
    const chosen = picker.host.value();
    expect(chosen && chosen.getHours() * 60 + chosen.getMinutes()).toBe(value);
    if (active !== undefined) expect(activeText()).toBe(active);
  });
});

describe('Time picker Alt+ArrowDown on a segment', () => {
  it.each([{ unit: 'hour' }, { unit: 'minute' }, { unit: 'dayPeriod' }])(
    'opens from $unit, focuses the trigger and leaves the unit',
    async ({ unit }) => {
      const picker = await setup();
      const text = segment(unit).textContent;
      segment(unit).focus();
      await picker.user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await listShown();
      expect(document.activeElement).toBe(trigger());
      expect(segment(unit).textContent).toBe(text);
      expect(activeText()).toBe('10:00 AM');
    },
  );
});

describe('Time picker list opened from code', () => {
  const openFromCode = async (focus: () => HTMLElement): Promise<Picker> => {
    const picker = await setup();
    focus().focus();
    picker.host.opened.set(true);
    await listShown();
    expect(document.activeElement).toBe(focus());
    return picker;
  };

  it('closes on Escape from a segment, and focus stays', async () => {
    const picker = await openFromCode(() => segment('minute'));
    await picker.user.keyboard('{Escape}');
    await listGone();
    expect(document.activeElement).toBe(segment('minute'));
  });

  it('steps the unit on ArrowUp from a segment and stays open', async () => {
    const picker = await openFromCode(() => segment('hour'));
    await picker.user.keyboard('{ArrowUp}');
    expect(picker.host.value()?.getHours()).toBe(11);
    await vi.waitFor(() => {
      expect(selectedText()).toBe('11:00 AM');
    });
    expect(picker.host.opened()).toBe(true);
  });

  it('moves the selection to a typed time', async () => {
    const picker = await openFromCode(() => segment('minute'));
    await picker.user.keyboard('30');
    await vi.waitFor(() => {
      expect(selectedText()).toBe('10:30 AM');
    });
  });

  it.each([{ key: '{ArrowDown}' }, { key: '{End}' }])('ignores $key on an outside Button', async ({ key }) => {
    const picker = await openFromCode(outside);
    const active = activeText();
    await picker.user.keyboard(key);
    expect(picker.host.opened()).toBe(true);
    expect(activeText()).toBe(active);
    expect(picker.host.value()).toEqual(at(10, 0));
  });

  it('closes on Escape with focus on an outside Button', async () => {
    const picker = await openFromCode(outside);
    await picker.user.keyboard('{Escape}');
    await listGone();
    expect(document.activeElement).toBe(outside());
  });

  it('closes on a press outside', async () => {
    const picker = await openFromCode(outside);
    await picker.user.click(screen.getByRole('button', { name: 'Outside' }));
    await listGone();
  });
});
