import { Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CckTimePicker,
  CckTimePickerImports,
  type TimePickerOptionSelectedDetails,
  type TimePickerChangeDetails,
} from '../index';
import { activeText, must, optionTexts, root, segment, stubOverlay, trigger } from './fixtures';

@Component({
  imports: [...CckTimePickerImports],
  template: `<cck-time-picker
      aria-label="Start"
      locale="en-US"
      [(value)]="value"
      [(opened)]="opened"
      [min]="min()"
      [max]="max()"
      [interval]="interval()"
      [options]="options()"
      [optionConfig]="optionConfig()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      (valueChangeDetails)="changes.push($event)"
      (optionSelected)="chosen.push($event)"
    />
    <button id="outside">Outside</button>`,
})
class Host {
  readonly value = signal<Date | null>(null);
  readonly opened = signal(false);
  readonly min = signal<string | undefined>('09:00');
  readonly max = signal<string | undefined>('11:00');
  readonly interval = signal<number | string | undefined>('30m');
  readonly options = signal<undefined>(undefined);
  readonly optionConfig = signal<undefined | ((o: { value: Date; label: string }) => { disabled?: boolean })>(
    undefined,
  );
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly changes: TimePickerChangeDetails[] = [];
  readonly chosen: TimePickerOptionSelectedDetails[] = [];
}

const setup = async (setValue?: Date | null) => {
  const rendered = await render(Host);
  const host = rendered.fixture.componentInstance;
  if (setValue !== undefined) {
    host.value.set(setValue);
    await rendered.fixture.whenStable();
  }
  return { ...rendered, host, user: userEvent.setup() };
};

describe('Time picker anatomy', () => {
  beforeEach(() => {
    stubOverlay();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the group, the field with direct segments and a combobox trigger', async () => {
    await setup();
    expect(screen.getByRole('group', { name: 'Start' })).toBe(root());
    const field = must(root().querySelector('.cck-time-picker__field'));
    const segments = Array.from(root().querySelectorAll('.cck-time-picker__segment'));
    expect(segments.length).toBeGreaterThan(0);
    expect(segments.every((s) => s.parentElement === field)).toBe(true);
    expect(root().getAttribute('data-state')).toBe('closed');
    expect(trigger().getAttribute('aria-label')).toBe('Choose time, Start');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().hasAttribute('aria-controls')).toBe(false);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('lists a generated range and names the list from the root', async () => {
    const { user } = await setup();
    await user.click(trigger());
    expect(await screen.findByRole('listbox', { name: 'Start' })).toBeTruthy();
    expect(optionTexts()).toEqual(['9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM']);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(activeText()).toBe('9:00 AM');
  });

  it('shows the list and the segments in the locale', async () => {
    const { fixture } = await render(
      `<cck-time-picker aria-label="Zeit" locale="de-DE" min="09:00" max="10:00" interval="30m" [opened]="true" />`,
      { imports: [...CckTimePickerImports] },
    );
    await fixture.whenStable();
    await screen.findByRole('listbox');
    expect(optionTexts()).toEqual(['09:00', '09:30', '10:00']);
    expect(screen.getAllByRole('spinbutton').map((s) => s.dataset.type)).toEqual(['hour', 'minute']);
  });
});

describe('Time picker choice', () => {
  beforeEach(() => {
    stubOverlay();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds today from null and reports the reason option', async () => {
    const { user, host } = await setup();
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '9:30 AM' }));
    const value = must(host.value());
    expect([value.getHours(), value.getMinutes(), value.getSeconds()]).toEqual([9, 30, 0]);
    expect(value.toDateString()).toBe(new Date().toDateString());
    expect(host.changes.map((c) => c.reason)).toEqual(['option']);
    expect(host.chosen).toHaveLength(1);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(root().hasAttribute('data-dirty')).toBe(true);
    expect(segment('hour').textContent).toBe('9');
  });

  it('keeps the date and the seconds', async () => {
    const { user, host } = await setup(new Date(2026, 11, 5, 14, 35, 20));
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '10:00 AM' }));
    expect(host.value()).toEqual(new Date(2026, 11, 5, 10, 0, 20));
  });

  it('does not report a change when the chosen time is the selected one, but reports the option', async () => {
    const { user, host } = await setup(new Date(2026, 11, 5, 9, 30, 45));
    await user.click(trigger());
    await waitFor(() => {
      expect(root().querySelector('.cck-time-picker__trigger')).toBeTruthy();
    });
    await screen.findByRole('listbox');
    expect(screen.getByRole('option', { selected: true }).textContent.trim()).toBe('9:30 AM');
    await user.click(screen.getByRole('option', { selected: true }));
    expect(host.value()).toEqual(new Date(2026, 11, 5, 9, 30, 45));
    expect(host.changes).toHaveLength(0);
    expect(host.chosen).toHaveLength(1);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('moves the selected option with a typed time and leaves the list open', async () => {
    const { user } = await setup(new Date(2026, 11, 5, 9, 0));
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(segment('minute'));
    await user.keyboard('30');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getByRole('option', { selected: true }).textContent.trim()).toBe('9:30 AM');
  });

  it('moves focus to the next segment after a typed hour, though the segments sit in the field part', async () => {
    const { user } = await setup();
    await user.click(segment('hour'));
    await user.keyboard('09');
    expect(document.activeElement).toBe(segment('minute'));
  });

  it('closes without a value change on a press outside, and a press on a segment keeps it open', async () => {
    const { user, host } = await setup();
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(segment('hour'));
    expect(screen.getByRole('listbox')).toBeTruthy();
    await user.click(must(document.getElementById('outside')));
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(host.value()).toBeNull();
    expect(document.activeElement).toBe(document.getElementById('outside'));
  });
});

describe('Time picker keyboard', () => {
  beforeEach(() => {
    stubOverlay();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens on Alt+ArrowDown on a segment, moves focus to the trigger and keeps the unit', async () => {
    const { user } = await setup(new Date(2026, 11, 5, 9, 30));
    segment('hour').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(trigger());
    expect(segment('hour').textContent).toBe('9');
    expect(activeText()).toBe('9:30 AM');
  });

  it('walks the list with arrows and chooses with Enter', async () => {
    const { user, host } = await setup();
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeText()).toBe('10:00 AM');
    await user.keyboard('{End}');
    expect(activeText()).toBe('11:00 AM');
    await user.keyboard('{Enter}');
    expect(must(host.value()).getHours()).toBe(11);
    expect(document.activeElement).toBe(trigger());
  });

  it('closes on Escape from a segment and from the trigger, and focus stays', async () => {
    const { user } = await setup();
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{ArrowUp}');
    await screen.findByRole('listbox');
    segment('hour').focus();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(document.activeElement).toBe(segment('hour'));
  });

  it('skips a disabled option', async () => {
    const { user, host, fixture } = await setup();
    host.optionConfig.set((o) => ({ disabled: o.value.getMinutes() === 30 }));
    await fixture.whenStable();
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    expect(
      screen.getAllByRole('option', { name: /:30/ }).every((o) => o.getAttribute('aria-disabled') === 'true'),
    ).toBe(true);
    await user.keyboard('{ArrowDown}');
    expect(activeText()).toBe('10:00 AM');
  });
});

describe('Time picker states', () => {
  beforeEach(() => {
    stubOverlay();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('never opens while disabled or read only, and disables the trigger', async () => {
    const { user, host, fixture } = await setup();
    host.readonly.set(true);
    await fixture.whenStable();
    expect(trigger().disabled).toBe(true);
    expect(segment('hour').getAttribute('tabindex')).toBe('0');
    host.opened.set(true);
    await fixture.whenStable();
    expect(screen.queryByRole('listbox')).toBeNull();
    host.readonly.set(false);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(trigger().disabled).toBe(true);
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens and closes from code without moving focus', async () => {
    const { host, fixture } = await setup();
    segment('hour').focus();
    host.opened.set(true);
    await fixture.whenStable();
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(segment('hour'));
    expect(trigger().getAttribute('aria-activedescendant')).toBeTruthy();
    host.opened.set(false);
    await fixture.whenStable();
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(document.activeElement).toBe(segment('hour'));
  });

  it('exports the component class and the imports list', () => {
    expect(CckTimePickerImports).toContain(CckTimePicker);
  });
});
