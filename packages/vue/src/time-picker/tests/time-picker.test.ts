// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { TimePickerContent, TimePickerField, TimePickerRoot, TimePickerTrigger, TimePickerTriggerIcon } from '../index';
import { activeText, must, optionTexts, picker, root, segment, stubTopLayer, trigger, types } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface Log {
  readonly values: (Date | null)[];
  readonly opens: boolean[];
}
const newLog = (): Log => ({ values: [], opens: [] });

/** A bound picker that logs what it is told, beside a button that is outside it. */
function controlled(log: Log, extra: () => Record<string, unknown> = () => ({})): ReturnType<typeof defineComponent> {
  return defineComponent({
    setup() {
      const value = ref<Date | null>(null);
      const open = ref(false);
      return () => [
        picker({
          min: '09:00',
          max: '11:00',
          interval: '30m',
          modelValue: value.value,
          'onUpdate:modelValue': (next: Date | null) => {
            value.value = next;
            log.values.push(next);
          },
          open: open.value,
          'onUpdate:open': (next: boolean) => {
            open.value = next;
            log.opens.push(next);
          },
          ...extra(),
        }),
        h('button', { id: 'outside', type: 'button' }, 'Outside'),
      ];
    },
  });
}
const outside = (): HTMLElement => must(document.getElementById('outside'));
const gone = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });
};
const firstSegment = (): HTMLElement => must(document.querySelector<HTMLElement>('[role="spinbutton"]'));

describe('TimePicker anatomy', () => {
  it('renders the group, the field with direct segments and a combobox trigger', () => {
    mountView(() => picker());
    expect(screen.getByRole('group', { name: 'Start' })).toBe(root());
    const field = must(root().querySelector('.cck-time-picker__field'));
    const segments = [...root().querySelectorAll('.cck-time-picker__segment')];
    expect(segments.length).toBeGreaterThan(0);
    expect(segments.every((element) => element.parentElement === field)).toBe(true);
    expect(root().getAttribute('data-state')).toBe('closed');
    expect(trigger().getAttribute('aria-label')).toBe('Choose time, Start');
    expect(trigger().getAttribute('role')).toBe('combobox');
    expect(trigger().getAttribute('type')).toBe('button');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().hasAttribute('aria-controls')).toBe(false);
    expect(trigger().querySelector('.cck-time-picker__trigger-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('lists a generated range in the overlay layer and names the list from the root', async () => {
    const user = userEvent.setup();
    mountView(() => h(controlled(newLog())));
    await user.click(trigger());
    const list = await screen.findByRole('listbox', { name: 'Start' });
    expect(root().contains(list)).toBe(false);
    expect(optionTexts()).toEqual(['9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM']);
    expect(root().getAttribute('data-state')).toBe('open');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(list.id);
    expect(activeText()).toBe('9:00 AM');
    expect(list.getAttribute('data-state')).toBe('open');
    expect(list.getAttribute('data-side')).toBeTruthy();
    expect(list.querySelector('.cck-time-picker__option-indicator')).toBeTruthy();
  });

  it('draws the layout from the parts when they are written', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(TimePickerRoot, { 'aria-label': 'Start', locale: 'de-DE', interval: '1h', min: '09:00', max: '10:00' }, () => [
        h(TimePickerField),
        h(TimePickerTrigger, null, () => h(TimePickerTriggerIcon, null, () => h('b', { 'data-testid': 'mine' }))),
        h(TimePickerContent),
      ]),
    );
    expect(screen.getByTestId('mine')).toBeTruthy();
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts()).toEqual(['09:00', '10:00']);
    expect(types()).toEqual(['hour', 'minute']);
  });

  it('shows the generated labels in the locale of the segments', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ locale: 'fa-IR', min: '09:00', max: '09:30', interval: '30m' }));
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts().every((text) => /[۰-۹]/.test(text))).toBe(true);
  });

  it('lists the given options in their order and refuses to open an empty list', async () => {
    const user = userEvent.setup();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const options = ref<{ value: Date | string; label: string }[]>([
      { value: '14:00', label: 'Afternoon' },
      { value: new Date(2026, 0, 1, 9, 0), label: 'Morning' },
    ]);
    mountView(() => picker({ options: options.value }));
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts()).toEqual(['Afternoon', 'Morning']);
    await user.keyboard('{Escape}');
    await gone();
    options.value = [];
    await nextTick();
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('CocoKits:'));
  });
});

describe('TimePicker choice', () => {
  it('builds today from null and emits the time', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() => h(controlled(log)));
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '9:30 AM' }));
    const value = must(log.values[0]);
    expect([value.getHours(), value.getMinutes(), value.getSeconds()]).toEqual([9, 30, 0]);
    expect(value.toDateString()).toBe(new Date().toDateString());
    expect(log.opens).toEqual([true, false]);
    await gone();
    expect(root().hasAttribute('data-dirty')).toBe(true);
    expect(segment('hour').textContent).toBe('9');
    expect(document.activeElement).toBe(trigger());
  });

  it('keeps the date and the seconds, and the focus where it was', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() =>
      picker({
        defaultValue: new Date(2026, 11, 5, 14, 35, 20),
        'onUpdate:modelValue': (v: Date | null) => log.values.push(v),
      }),
    );
    segment('hour').focus();
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '9:30 AM' }));
    expect(log.values).toEqual([new Date(2026, 11, 5, 9, 30, 20)]);
  });

  it('writes the seconds of an option at second granularity', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() =>
      picker({
        granularity: 'second',
        interval: '30m',
        defaultValue: new Date(2026, 11, 5, 14, 35, 20),
        'onUpdate:modelValue': (v: Date | null) => log.values.push(v),
      }),
    );
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '9:30:00 AM' }));
    expect(log.values).toEqual([new Date(2026, 11, 5, 9, 30, 0)]);
  });

  it('reports no change for the selected time and still closes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mountView(() => picker({ defaultValue: new Date(2026, 11, 5, 9, 30, 45), 'onUpdate:modelValue': onChange }));
    await user.click(trigger());
    await screen.findByRole('listbox');
    const selected = screen.getByRole('option', { selected: true });
    expect(selected.textContent.trim()).toBe('9:30 AM');
    await user.click(selected);
    expect(onChange).not.toHaveBeenCalled();
    await gone();
  });

  it('moves the selected option with a typed time and leaves the list open', async () => {
    const user = userEvent.setup();
    mountView(() => h(controlled(newLog())));
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(segment('hour'));
    await user.keyboard('0930');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getByRole('option', { selected: true }).textContent.trim()).toBe('9:30 AM');
  });

  it('moves focus from a typed hour to the minute although the segments sit in the field part', async () => {
    const user = userEvent.setup();
    mountView(() => picker());
    await user.click(segment('hour'));
    await user.keyboard('09');
    expect(document.activeElement).toBe(segment('minute'));
  });

  it('closes on a press outside, keeps the value and leaves focus where the press lands', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() => h(controlled(log)));
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(segment('hour'));
    expect(screen.getByRole('listbox')).toBeTruthy();
    await user.click(outside());
    await gone();
    expect(log.values).toEqual([]);
    expect(document.activeElement).toBe(outside());
  });

  it('closes when a press lands on the trigger again', async () => {
    const user = userEvent.setup();
    mountView(() => h(controlled(newLog())));
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(trigger());
    await gone();
  });
});

describe('TimePicker keyboard', () => {
  it('opens on Alt+ArrowDown on a segment, moves focus to the trigger and keeps the unit', async () => {
    const user = userEvent.setup();
    mountView(() => h(controlled(newLog())));
    segment('hour').focus();
    await user.keyboard('9');
    segment('hour').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(trigger());
    expect(segment('hour').textContent).toBe('9');
  });

  it('walks the list with the arrows and chooses with Enter', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() => h(controlled(log)));
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeText()).toBe('10:00 AM');
    await user.keyboard('{End}');
    expect(activeText()).toBe('11:00 AM');
    await user.keyboard('{Home}');
    expect(activeText()).toBe('9:00 AM');
    await user.keyboard('{End}{Enter}');
    expect(must(log.values[0]).getHours()).toBe(11);
    expect(document.activeElement).toBe(trigger());
    await gone();
  });

  it('opens on the last option with End and on the first with ArrowUp', async () => {
    const user = userEvent.setup();
    mountView(() => h(controlled(newLog())));
    trigger().focus();
    await user.keyboard('{End}');
    await screen.findByRole('listbox');
    expect(activeText()).toBe('11:00 AM');
    await user.keyboard('{Escape}');
    await gone();
    await user.keyboard('{ArrowUp}');
    await screen.findByRole('listbox');
    expect(activeText()).toBe('9:00 AM');
  });

  it('closes on Escape from the trigger and from a segment, and focus stays', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() => h(controlled(log)));
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    await gone();
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{ArrowUp}');
    await screen.findByRole('listbox');
    segment('hour').focus();
    await user.keyboard('{Escape}');
    await gone();
    expect(document.activeElement).toBe(segment('hour'));
    expect(log.opens).toEqual([true, false, true, false]);
    expect(log.values).toEqual([]);
  });

  it('closes on Tab without choosing', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() => h(controlled(log)));
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.tab();
    await gone();
    expect(log.values).toEqual([]);
    expect(document.activeElement).toBe(outside());
  });

  it('chooses with Alt+ArrowUp', async () => {
    const user = userEvent.setup();
    const log = newLog();
    mountView(() => h(controlled(log)));
    trigger().focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Alt>}{ArrowUp}{/Alt}');
    await gone();
    expect(log.values.map((value) => value?.getMinutes())).toEqual([30]);
  });

  it('skips a disabled option and gives the function a Date on the value day', async () => {
    const user = userEvent.setup();
    const optionConfig = vi.fn((option: { value: Date; label: string }) => ({
      disabled: option.value.getMinutes() === 30,
    }));
    mountView(() => h(controlled(newLog(), () => ({ optionConfig }))));
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    const disabled = screen.getAllByRole('option', { name: /:30/ });
    expect(disabled.every((option) => option.getAttribute('aria-disabled') === 'true')).toBe(true);
    expect(disabled.every((option) => option.hasAttribute('data-disabled'))).toBe(true);
    expect(optionConfig.mock.calls[0]?.[0].value).toBeInstanceOf(Date);
    await user.keyboard('{ArrowDown}');
    expect(activeText()).toBe('10:00 AM');
    await user.click(must(disabled[0]));
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('does nothing on keys while the list is open from code and focus is outside, and a press outside closes', async () => {
    const user = userEvent.setup();
    const log = newLog();
    const Host = defineComponent({
      setup() {
        const open = ref(false);
        return () => [
          h('button', { id: 'opener', type: 'button', onClick: () => (open.value = true) }, 'Open'),
          picker({
            open: open.value,
            'onUpdate:open': (next: boolean) => (open.value = next),
            'onUpdate:modelValue': (v: Date | null) => log.values.push(v),
          }),
          h('button', { id: 'outside', type: 'button' }, 'Outside'),
        ];
      },
    });
    mountView(() => h(Host));
    await user.click(must(document.getElementById('opener')));
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(document.getElementById('opener'));
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(log.values).toEqual([]);
    await user.click(outside());
    await gone();
  });
});

describe('TimePicker states', () => {
  it('never opens while disabled or read only, and disables the trigger', async () => {
    const user = userEvent.setup();
    const state = ref<'readonly' | 'disabled'>('readonly');
    mountView(() => picker({ readonly: state.value === 'readonly', disabled: state.value === 'disabled' }));
    expect(trigger().disabled).toBe(true);
    expect(segment('hour').getAttribute('tabindex')).toBe('0');
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
    state.value = 'disabled';
    await nextTick();
    expect(trigger().disabled).toBe(true);
    expect(segment('hour').hasAttribute('tabindex')).toBe(false);
    expect(root().hasAttribute('data-disabled')).toBe(true);
  });

  it('closes an open list when the picker turns read only and moves focus to the first segment', async () => {
    const user = userEvent.setup();
    const readonly = ref(false);
    mountView(() => h(controlled(newLog(), () => ({ readonly: readonly.value }))));
    await user.click(trigger());
    await screen.findByRole('listbox');
    trigger().focus();
    readonly.value = true;
    await gone();
    expect(document.activeElement).toBe(firstSegment());
  });

  it('opens and closes from code without moving focus, with the highlight on the selected time', async () => {
    const open = ref(true);
    mountView(() =>
      picker({ min: '09:00', max: '11:00', open: open.value, defaultValue: new Date(2026, 0, 1, 10, 0) }),
    );
    segment('hour').focus();
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(segment('hour'));
    expect(activeText()).toBe('10:00 AM');
    open.value = false;
    await gone();
    expect(document.activeElement).toBe(segment('hour'));
  });

  it('starts open with defaultOpen and never opens a picker that cannot', async () => {
    mountView(() => picker({ defaultOpen: true }));
    await screen.findByRole('listbox');
    cleanup();
    mountView(() => picker({ defaultOpen: true, disabled: true }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('lets a consumer click handler veto the open', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(TimePickerRoot, { 'aria-label': 'Start', locale: 'en-US' }, () => [
        h(TimePickerField),
        h(TimePickerTrigger, {
          onClick: (event: Event) => {
            event.preventDefault();
          },
        }),
        h(TimePickerContent),
      ]),
    );
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('reaches the first segment through the exposed focus method', () => {
    const picked = ref<{ focus: () => void } | null>(null);
    mountView(() => h(TimePickerRoot, { ref: picked, 'aria-label': 'Start', locale: 'en-US' }));
    picked.value?.focus();
    expect(document.activeElement).toBe(firstSegment());
  });
});
