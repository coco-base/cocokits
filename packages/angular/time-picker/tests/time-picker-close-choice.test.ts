import { screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activeText, root, segment, stubOverlay, trigger } from './fixtures';
import {
  at,
  listGone,
  listShown,
  openFromTrigger,
  outside,
  parts,
  renderPicker,
  type Picker,
  type PickerHost,
} from './harness';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

interface CloseRow {
  readonly name: string;
  readonly act: (picker: Picker) => Promise<unknown>;
  /** Where focus is after the close; `trigger` had it when the list opened. */
  readonly focus: () => Element;
}

describe('Time picker closes without a choice', () => {
  it.each<CloseRow>([
    { name: 'Escape', act: ({ user }) => user.keyboard('{Escape}'), focus: trigger },
    { name: 'a press on the trigger', act: ({ user }) => user.click(trigger()), focus: trigger },
    {
      name: 'the open model set to closed',
      act: ({ host }) => {
        host.opened.set(false);
        return Promise.resolve();
      },
      focus: trigger,
    },
    { name: 'Tab', act: ({ user }) => user.tab(), focus: outside },
    { name: 'Shift+Tab', act: ({ user }) => user.tab({ shift: true }), focus: () => segment('dayPeriod') },
    { name: 'a press outside', act: ({ user }) => user.click(outside()), focus: outside },
  ])('$name keeps the value', async ({ name, act, focus }) => {
    const picker = await renderPicker((host) => {
      host.value.set(at(10, 0));
    });
    await openFromTrigger(picker);
    await picker.user.keyboard('{ArrowDown}');
    await act(picker);
    await picker.fixture.whenStable();
    // Shift+Tab stays inside the picker: only the list closes.
    expect(picker.host.opened()).toBe(false);
    expect(document.activeElement).toBe(focus());
    expect(picker.host.value()).toEqual(at(10, 0));
    expect(picker.host.changes, name).toEqual([]);
    expect(picker.host.chosen).toEqual([]);
  });

  it('a press on a segment keeps the list open', async () => {
    const picker = await renderPicker();
    await openFromTrigger(picker);
    await picker.user.click(segment('hour'));
    await picker.fixture.whenStable();
    expect(picker.host.opened()).toBe(true);
    expect(document.activeElement).toBe(segment('hour'));
  });

  it('Enter with no highlight only closes', async () => {
    const picker = await renderPicker((host) => {
      host.optionConfig.set(() => ({ disabled: true }));
    });
    await openFromTrigger(picker);
    expect(activeText()).toBe('');
    await picker.user.keyboard('{Enter}');
    await picker.fixture.whenStable();
    expect(picker.host.opened()).toBe(false);
    expect(picker.host.changes).toEqual([]);
  });

  it.each([
    {
      name: 'disabled',
      set: (host: PickerHost) => {
        host.disabled.set(true);
      },
    },
    {
      name: 'read only',
      set: (host: PickerHost) => {
        host.readonly.set(true);
      },
    },
  ])('closes when the picker becomes $name', async ({ set }) => {
    const picker = await renderPicker((host) => {
      host.value.set(at(10, 0));
    });
    await openFromTrigger(picker);
    set(picker.host);
    await listGone();
    expect(picker.host.opens).toEqual([true, false]);
    expect(picker.host.value()).toEqual(at(10, 0));
  });
});

interface ChoiceRow {
  readonly name: string;
  readonly before: Date | null;
  readonly granularity?: 'second';
  /** Leaves a segment empty (over a value) or only one filled (from null) before the choice. */
  readonly halfFilled?: boolean;
  readonly option: string;
  readonly after: string;
  readonly changed: boolean;
}

describe('Time picker choice', () => {
  it.each<ChoiceRow>([
    { name: 'from null', before: null, option: '9:30 AM', after: '7 9:30:0.0', changed: true },
    {
      name: 'from a half-filled field with no value',
      before: null,
      halfFilled: true,
      option: '9:30 AM',
      after: '7 9:30:0.0',
      changed: true,
    },
    { name: 'over a value', before: at(14, 35, 20), option: '9:30 AM', after: '5 9:30:20.0', changed: true },
    {
      name: 'over a half-filled value',
      before: at(14, 35, 20),
      halfFilled: true,
      option: '9:30 AM',
      after: '5 9:30:20.0',
      changed: true,
    },
    { name: 'of the selected option', before: at(9, 30, 45), option: '9:30 AM', after: '5 9:30:45.0', changed: false },
    {
      name: 'at second granularity',
      before: at(14, 35, 20),
      granularity: 'second',
      option: '9:30:00 AM',
      after: '5 9:30:0.0',
      changed: true,
    },
  ])('$name', async ({ before, granularity, halfFilled, option, after, changed }) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 7, 12, 0));
    const picker = await renderPicker((host) => {
      host.value.set(before);
      host.granularity.set(granularity);
    });
    if (halfFilled) {
      await picker.user.click(segment(before ? 'dayPeriod' : 'hour'));
      await picker.user.keyboard(before ? '{Backspace}' : '8');
    }
    await picker.user.click(trigger());
    await listShown();
    await picker.user.click(screen.getByRole('option', { name: option }));
    await picker.fixture.whenStable();
    expect(parts(picker.host.value())).toBe(after);
    expect(picker.host.opened()).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(picker.host.changes.map((change) => change.reason)).toEqual(changed ? ['option'] : []);
    expect(picker.host.chosen.map((chosen) => parts(chosen.value))).toEqual([after]);
    expect(root().hasAttribute('data-dirty')).toBe(changed);
    expect(segment('minute').textContent).toBe('30');
  });
});

describe('Time picker disabled options', () => {
  it('marks them, does nothing on a press, and gives the function the day of the value', async () => {
    const optionConfig = vi.fn((option: { value: Date }) => ({ disabled: option.value.getMinutes() === 30 }));
    const picker = await renderPicker((host) => {
      host.value.set(at(10, 0));
      host.optionConfig.set(optionConfig);
    });
    await openFromTrigger(picker);
    const option = screen.getByRole('option', { name: '9:30 AM' });
    expect(option.getAttribute('aria-disabled')).toBe('true');
    expect(option.hasAttribute('data-disabled')).toBe(true);
    expect(optionConfig.mock.calls.every(([entry]) => entry.value.toDateString() === at(0, 0).toDateString())).toBe(
      true,
    );
    await picker.user.click(option);
    expect(picker.host.opened()).toBe(true);
    expect(picker.host.value()).toEqual(at(10, 0));
  });
});
