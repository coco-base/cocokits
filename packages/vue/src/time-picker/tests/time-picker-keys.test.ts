// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { activeText, must, picker, segment, stubTopLayer, trigger } from './fixtures';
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
      optionConfig: (option: { value: Date }) => ({
        disabled: option.value.getHours() === 9 && option.value.getMinutes() === 0,
      }),
    },
  });

/** Fires one `keydown`; the result is whether the picker prevented it. */
const press = async (element: Element, key: string, altKey = false): Promise<boolean> => {
  const prevented = !element.dispatchEvent(
    new KeyboardEvent('keydown', { key, altKey, bubbles: true, cancelable: true }),
  );
  await nextTick();
  return prevented;
};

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
    expect(await press(trigger(), key, alt)).toBe(active !== null);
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
    expect(await press(trigger(), key, alt)).toBe(prevented);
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
    await host.setOpened(true);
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

describe('TimePicker highlight and value while open', () => {
  it('follows a typed time, so Enter on the trigger keeps it', async () => {
    const host = renderPicker({ value: at(9, 0) });
    await openFromTrigger(host);
    segment('hour').focus();
    await host.user.keyboard('930');
    await waitFor(() => {
      expect(selectedText()).toBe('9:30 AM');
    });
    expect(screen.getByRole('option', { selected: true }).hasAttribute('data-selected')).toBe(true);
    expect(activeText()).toBe('9:30 AM');
    trigger().focus();
    await host.user.keyboard('{Enter}');
    await listGone();
    expect(parts9(host.value())).toBe('9:30');
  });

  it('follows a value written from outside and scrolls to it', async () => {
    const host = renderPicker({ value: at(9, 0) });
    await openFromTrigger(host);
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.textContent.trim());
    };
    await host.setValue(at(11, 0));
    expect(activeText()).toBe('11:00 AM');
    expect(scrolled).toEqual(['11:00 AM']);
  });
});

const parts9 = (date: Date | null): string => `${String(must(date).getHours())}:${String(must(date).getMinutes())}`;

interface RevealRow {
  readonly name: string;
  readonly open: (host: Host) => Promise<unknown>;
  readonly option: string;
}

describe('TimePicker scrolls after the list is placed', () => {
  /** What was scrolled, and whether the list had its measured width then. */
  const record = (): { option: string; placed: boolean }[] => {
    const scrolled: { option: string; placed: boolean }[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      const list = this.closest<HTMLElement>('[role="listbox"]');
      scrolled.push({
        option: this.textContent.trim(),
        placed: list?.style.getPropertyValue('--anchor-width') !== '',
      });
    };
    return scrolled;
  };

  it.each<RevealRow>([
    { name: 'a press', open: ({ user }) => user.click(trigger()), option: '10:30 AM' },
    {
      name: 'ArrowDown',
      open: ({ user }) => {
        trigger().focus();
        return user.keyboard('{ArrowDown}');
      },
      option: '10:30 AM',
    },
    {
      name: 'End',
      open: ({ user }) => {
        trigger().focus();
        return user.keyboard('{End}');
      },
      option: '11:00 AM',
    },
    {
      name: 'Alt+ArrowDown on a segment',
      open: ({ user }) => {
        segment('hour').focus();
        return user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      },
      option: '10:30 AM',
    },
    { name: 'code', open: (host) => host.setOpened(true), option: '10:30 AM' },
  ])('on an open by $name, also the second time', async ({ open, option }) => {
    const host = renderPicker({ value: at(10, 30) });
    const scrolled = record();
    for (let round = 0; round < 2; round += 1) {
      scrolled.length = 0;
      await open(host);
      await listShown();
      await waitFor(() => {
        expect(scrolled).toEqual([{ option, placed: true }]);
      });
      await host.setOpened(false);
      await listGone();
    }
  });

  it('on a list that is open at the start', async () => {
    const scrolled = record();
    mountView(() => picker({ defaultValue: at(10, 30), defaultOpen: true, min: '09:00', max: '11:00' }));
    await listShown();
    await waitFor(() => {
      expect(scrolled).toEqual([{ option: '10:30 AM', placed: true }]);
    });
  });
});
