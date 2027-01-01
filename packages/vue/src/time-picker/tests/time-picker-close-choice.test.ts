// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { activeText, must, root, segment, stubTopLayer, trigger } from './fixtures';
import { at, focused, listGone, openFromTrigger, outside, parts, renderPicker, type Host } from './harness';

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface CloseRow {
  readonly name: string;
  readonly act: (host: Host) => Promise<unknown>;
  /** Where focus is after the close; the trigger had it when the list opened. */
  readonly focus: () => Element;
}

describe('TimePicker closes without a choice', () => {
  it.each<CloseRow>([
    { name: 'Escape', act: ({ user }) => user.keyboard('{Escape}'), focus: trigger },
    { name: 'a press on the trigger', act: ({ user }) => user.click(trigger()), focus: trigger },
    { name: 'the open model set to closed', act: (host) => host.setOpened(false), focus: trigger },
    { name: 'Tab', act: ({ user }) => user.tab(), focus: outside },
    { name: 'Shift+Tab', act: ({ user }) => user.tab({ shift: true }), focus: () => segment('dayPeriod') },
    { name: 'a press outside', act: ({ user }) => user.click(outside()), focus: outside },
  ])('$name keeps the value', async ({ act, focus }) => {
    const host = renderPicker({ value: at(10, 0) });
    await openFromTrigger(host);
    await host.user.keyboard('{ArrowDown}');
    await act(host);
    await listGone();
    expect(focused()).toBe(focus());
    expect(host.value()).toEqual(at(10, 0));
    expect(host.values).toEqual([]);
  });
});

const afterButton = (picker: () => VNode): VNode => h('div', [h('button', { type: 'button' }, 'Before'), picker()]);

interface LeaveRow {
  readonly name: string;
  readonly from: () => HTMLElement;
  readonly act: (host: Host) => Promise<unknown>;
}

describe('TimePicker focus leaves the picker', () => {
  it.each<LeaveRow>([
    {
      name: 'Shift+Tab out of the first segment',
      from: () => segment('hour'),
      act: ({ user }) => user.tab({ shift: true }),
    },
    { name: 'Tab out of the trigger', from: trigger, act: ({ user }) => user.tab() },
    {
      name: 'a focus() call to an outside element',
      from: () => segment('minute'),
      act: () => {
        outside().focus();
        return Promise.resolve();
      },
    },
  ])('$name closes the list with one report', async ({ from, act }) => {
    const host = renderPicker({ value: at(10, 0), wrap: afterButton });
    from().focus();
    await host.setOpened(true);
    await screen.findByRole('listbox');
    await act(host);
    await listGone();
    expect(host.opens).toEqual([false]);
    expect(host.values).toEqual([]);
  });

  it('stays open on a move between a segment and the trigger', async () => {
    const host = renderPicker({ value: at(10, 0) });
    await openFromTrigger(host);
    segment('hour').focus();
    trigger().focus();
    segment('minute').focus();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(host.opens).toEqual([true]);
  });

  it('emits blur and marks touched as before', async () => {
    const onBlur = vi.fn();
    const host = renderPicker({ props: { onBlur } });
    await openFromTrigger(host);
    await host.user.tab();
    await listGone();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-focused')).toBe(false);
  });

  it('keeps a list opened from code while focus is outside', async () => {
    const host = renderPicker();
    outside().focus();
    await host.setOpened(true);
    await screen.findByRole('listbox');
    outside().blur();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(host.opens).toEqual([]);
  });
});

const inFormField = (picker: () => VNode): VNode =>
  h(FormField, null, { label: () => h(Label, null, () => 'Start'), default: picker });

describe('TimePicker inside a FormField', () => {
  it.each([
    { name: 'an enabled option', option: '9:30 AM' },
    { name: 'a disabled option', option: '9:00 AM' },
  ])('a press on $name leaves focus on the trigger', async ({ option }) => {
    const host = renderPicker({
      wrap: inFormField,
      props: {
        optionConfig: ({ value }: { value: Date }) => ({
          disabled: value.getHours() === 9 && value.getMinutes() === 0,
        }),
      },
    });
    await openFromTrigger(host);
    await host.user.click(screen.getByRole('option', { name: option }));
    expect(focused()).toBe(trigger());
  });

  it.each([
    { name: 'the padding of the box', target: () => must(root().parentElement) },
    { name: 'the field part', target: () => must(root().querySelector<HTMLElement>('.cck-time-picker__field')) },
    { name: 'the root', target: root },
  ])('a press on $name focuses the first segment, also a second time', async ({ target }) => {
    const host = renderPicker({ wrap: inFormField });
    await host.user.click(target());
    expect(focused()).toBe(segment('hour'));
    await host.user.click(target());
    expect(focused()).toBe(segment('hour'));
  });
});

describe('TimePicker list opened from code', () => {
  it('gives optionConfig the current day while the value is empty, also after midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 5, 23, 59));
    const optionConfig = vi.fn((option: { value: Date }) => ({ disabled: option.value.getHours() > 23 }));
    const host = renderPicker({ props: { optionConfig } });
    vi.setSystemTime(new Date(2026, 11, 6, 0, 1));
    await host.setOpened(true);
    await screen.findByRole('listbox');
    expect(optionConfig.mock.lastCall?.[0].value.getDate()).toBe(6);
  });
});

/** The width of each box the list can line up with. */
const widthOf = (element: Element): number => {
  if (element.classList.contains('cck-time-picker')) return 200;
  return element.querySelector(':scope > .cck-time-picker') === null ? 0 : 320;
};

describe('TimePicker list box', () => {
  it.each([
    { name: 'the root when it stands alone', wrap: undefined, width: '200px' },
    { name: 'the box of the FormField', wrap: inFormField, width: '320px' },
  ])('lines up with $name', async ({ wrap, width }) => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return DOMRect.fromRect({ x: 0, y: 0, width: widthOf(this), height: 20 });
    });
    const host = renderPicker({ wrap });
    const list = await openFromTrigger(host);
    await waitFor(() => {
      expect(list.style.getPropertyValue('--anchor-width')).toBe(width);
    });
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

describe('TimePicker choice table', () => {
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
    const host = renderPicker({ value: before, props: { granularity } });
    if (halfFilled) {
      await host.user.click(segment(before ? 'dayPeriod' : 'hour'));
      await host.user.keyboard(before ? '{Backspace}' : '8');
    }
    await openFromTrigger(host);
    await host.user.click(screen.getByRole('option', { name: option }));
    await listGone();
    expect(parts(host.value() ?? before)).toBe(after);
    expect(focused()).toBe(trigger());
    expect(host.values).toHaveLength(changed ? 1 : 0);
    expect(root().hasAttribute('data-dirty')).toBe(changed);
    expect(segment('minute').textContent).toBe('30');
  });

  it.each([{ keys: '{Enter}' }, { keys: ' ' }, { keys: '{Alt>}{ArrowUp}{/Alt}' }])(
    'only closes on $keys with no highlight',
    async ({ keys }) => {
      const host = renderPicker({ props: { optionConfig: () => ({ disabled: true }) } });
      await openFromTrigger(host);
      expect(activeText()).toBeUndefined();
      await host.user.keyboard(keys);
      await waitFor(() => {
        expect(host.opened()).toBe(false);
      });
      expect(host.values).toEqual([]);
    },
  );
});

describe('TimePicker with a parent that opens the list again', () => {
  it('has a highlighted option again after a close and after a choice', async () => {
    const host = renderPicker({ value: at(10, 0) });
    await host.setOpened(true);
    await screen.findByRole('listbox');
    trigger().focus();
    await host.user.keyboard('{ArrowDown}{Escape}');
    await host.setOpened(true);
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(activeText()).toBe('10:00 AM');
    await host.user.keyboard('{ArrowDown}{Enter}');
    await host.setOpened(true);
    expect(host.value()).toEqual(at(10, 30));
    expect(activeText()).toBe('10:30 AM');
    // The next Enter chooses again: it does not only ask for a close.
    await host.user.keyboard('{ArrowDown}{Enter}');
    expect(host.value()).toEqual(at(11, 0));
    expect(host.opens).toEqual([false, false, false]);
  });
});
