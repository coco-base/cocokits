import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTimePickerImports, type CckTimePicker, type TimePickerOption } from '../index';
import { activeText, root, segment, stubOverlay, trigger } from './fixtures';
import { at, listGone, listShown, openFromTrigger, outside, renderPicker, selectedText, type Picker } from './harness';

let scrolled: Element[] = [];

beforeEach(() => {
  scrolled = [];
  stubOverlay().mockImplementation(function (this: Element) {
    if (this.isConnected) scrolled.push(this);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const lastScrolled = (): string | undefined => scrolled.at(-1)?.textContent.trim();

describe('Time picker list shows its highlighted option', () => {
  it.each<{ name: string; open: (picker: Picker) => Promise<unknown>; option: string }>([
    { name: 'a press', open: ({ user }) => user.click(trigger()), option: '10:30 AM' },
    { name: 'a key', open: openFromTrigger, option: '10:30 AM' },
    {
      name: 'End',
      open: ({ user }) => {
        trigger().focus();
        return user.keyboard('{End}');
      },
      option: '11:00 AM',
    },
    {
      name: 'code',
      open: ({ host }) => {
        host.opened.set(true);
        return Promise.resolve();
      },
      option: '10:30 AM',
    },
    { name: 'open at start', open: () => Promise.resolve(), option: '10:30 AM' },
  ])('asks it to scroll into view after the list rendered, opened by $name', async ({ name, open, option }) => {
    const picker = await renderPicker((host) => {
      host.value.set(at(10, 30));
      if (name === 'open at start') host.opened.set(true);
    });
    await open(picker);
    await listShown();
    await vi.waitFor(() => {
      expect(lastScrolled()).toBe(option);
    });
    expect(scrolled.at(-1)?.getAttribute('role')).toBe('option');
  });

  it('asks again after a second open', async () => {
    const picker = await renderPicker((host) => {
      host.value.set(at(10, 30));
    });
    await openFromTrigger(picker);
    await picker.user.keyboard('{Escape}');
    await listGone();
    scrolled = [];
    await picker.user.keyboard('{ArrowDown}');
    await listShown();
    await vi.waitFor(() => {
      expect(lastScrolled()).toBe('10:30 AM');
    });
  });
});

describe('Time picker highlight follows the value while open', () => {
  it('moves the selection, the active option and the scroll to a typed time, and Enter keeps it', async () => {
    const picker = await renderPicker((host) => {
      host.value.set(at(9, 0));
    });
    await openFromTrigger(picker);
    expect(activeText()).toBe('9:00 AM');
    await picker.user.click(segment('minute'));
    await picker.user.keyboard('30');
    await vi.waitFor(() => {
      expect(selectedText()).toBe('9:30 AM');
    });
    expect(screen.getByRole('option', { selected: true }).hasAttribute('data-selected')).toBe(true);
    expect(activeText()).toBe('9:30 AM');
    expect(lastScrolled()).toBe('9:30 AM');
    trigger().focus();
    await picker.user.keyboard('{Enter}');
    await listGone();
    expect(picker.host.value()?.getMinutes()).toBe(30);
  });

  it('follows a value written from code', async () => {
    const picker = await renderPicker();
    await openFromTrigger(picker);
    picker.host.value.set(at(10, 0));
    await vi.waitFor(() => {
      expect(activeText()).toBe('10:00 AM');
    });
  });

  it('asks optionConfig nothing while closed, also after a value change', async () => {
    const optionConfig = vi.fn(() => ({}));
    const picker = await renderPicker((host) => {
      host.optionConfig.set(optionConfig);
    });
    picker.host.value.set(at(10, 0));
    await picker.fixture.whenStable();
    expect(optionConfig).not.toHaveBeenCalled();
    await openFromTrigger(picker);
    expect(optionConfig).toHaveBeenCalled();
  });

  it('keeps the list out of the tab order', async () => {
    await openFromTrigger(await renderPicker());
    expect(screen.getByRole('listbox').getAttribute('tabindex')).toBe('-1');
  });
});

describe('Time picker list closes when focus leaves the picker', () => {
  it.each<{ name: string; from: () => HTMLElement; leave: (picker: Picker) => Promise<unknown> }>([
    {
      name: 'Shift+Tab out of the first segment',
      from: () => segment('hour'),
      leave: (p) => p.user.tab({ shift: true }),
    },
    { name: 'Tab out from the trigger', from: trigger, leave: (p) => p.user.tab() },
    {
      name: 'a focus() call from a segment',
      from: () => segment('minute'),
      leave: () => {
        outside().focus();
        return Promise.resolve();
      },
    },
  ])('closes once on $name', async ({ from, leave }) => {
    const picker = await renderPicker((host) => {
      host.opened.set(true);
    });
    await listShown();
    from().focus();
    picker.host.opens.length = 0;
    await leave(picker);
    await listGone();
    expect(picker.host.opened()).toBe(false);
    expect(picker.host.opens).toEqual([false]);
  });

  it('stays open on a move between a segment and the trigger', async () => {
    const picker = await renderPicker();
    await openFromTrigger(picker);
    segment('hour').focus();
    trigger().focus();
    segment('minute').focus();
    await picker.fixture.whenStable();
    expect(picker.host.opened()).toBe(true);
  });

  it('stays open when opened from code while focus is outside', async () => {
    const picker = await renderPicker();
    outside().focus();
    picker.host.opened.set(true);
    await listShown();
    await picker.fixture.whenStable();
    expect(picker.host.opened()).toBe(true);
    expect(document.activeElement).toBe(outside());
  });
});

describe('Time picker list closes with one report when it loses its last option', () => {
  it.each(
    ['the user', '`opened`', 'open()'].flatMap((by) => [
      { by, name: 'is empty', left: [] },
      { by, name: 'has no valid time', left: [{ value: '25:00', label: 'none' }] },
    ]),
  )('opened by $by, when `options` $name', async ({ by, left }) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const nine: TimePickerOption[] = [{ value: '09:00', label: '9' }];
    const [given, isOpen] = [signal(nine), signal(false)];
    const [onOpened, onTouch, onFocusOut] = [vi.fn(), vi.fn(), vi.fn()];
    const { fixture } = await render(
      `<cck-time-picker #picker aria-label="x" [(opened)]="isOpen" [options]="given()"
        (openedChange)="onOpened($event)" (touch)="onTouch()" (focusout)="onFocusOut()" />`,
      {
        imports: [...CckTimePickerImports],
        componentProperties: { given, isOpen, onOpened, onTouch, onFocusOut },
      },
    );
    const picker = fixture.debugElement.children[0]?.references.picker as CckTimePicker;
    const user = userEvent.setup();
    trigger().focus();
    if (by === 'the user') await user.keyboard('{ArrowDown}');
    else if (by === 'open()') picker.open();
    else isOpen.set(true);
    await screen.findByRole('listbox');
    const reports = by === 'the user' ? [[true], [false]] : [[false]];

    given.set(left);
    await fixture.whenStable();
    expect(root().dataset.state).toBe('closed');
    expect(onOpened.mock.calls).toEqual(reports);
    expect(isOpen()).toBe(false);
    await listGone();
    expect(trigger().hasAttribute('aria-activedescendant')).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-focused')).toBe(true);

    given.set(nine);
    await fixture.whenStable();
    expect(root().dataset.state).toBe('closed');
    isOpen.set(true);
    await fixture.whenStable();
    expect(root().dataset.state).toBe('open');
    expect(onOpened.mock.calls).toEqual(reports);

    given.set([]);
    await fixture.whenStable();
    given.set(nine);
    await fixture.whenStable();
    await user.keyboard('{ArrowDown}');
    expect(root().dataset.state).toBe('open');
    expect(onOpened.mock.calls).toEqual([...reports, [false], [true]]);
    expect(onFocusOut).not.toHaveBeenCalled();
    expect(onTouch).not.toHaveBeenCalled();
  });
});

describe('Time picker reads today when the user acts', () => {
  it('writes the new day and gives it to optionConfig after midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 5, 23, 59));
    const optionConfig = vi.fn<(option: { value: Date }) => object>(() => ({}));
    const picker = await renderPicker((host) => {
      host.optionConfig.set(optionConfig);
    });
    // Focus first: nothing of the picker changes between midnight and the key.
    trigger().focus();
    await picker.fixture.whenStable();
    vi.setSystemTime(new Date(2026, 11, 6, 0, 1));
    await picker.user.keyboard('{ArrowDown}');
    await listShown();
    expect([...new Set(optionConfig.mock.calls.map(([option]) => option.value.getDate()))]).toEqual([6]);
    await picker.user.keyboard('{Enter}');
    expect(picker.host.value()?.getDate()).toBe(6);
  });
});
