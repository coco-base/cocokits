// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h, nextTick, ref, shallowRef, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { mountView } from '../../internal/tests/mount-helpers';
import { LEVELS, setAt, withLevels } from '../../internal/tests/config-levels';
import {
  TimePickerContent,
  TimePickerField,
  TimePickerRoot,
  TimePickerTrigger,
  provideTimePickerConfig,
  type TimePickerConfig,
  type TimePickerOptionConfig,
} from '../index';
import { hiddenInput, must, picker, segment, stubTopLayer, trigger } from './fixtures';
import { at, focused, openFromTrigger, renderPicker } from './harness';

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface StateRow {
  readonly name: string;
  readonly ui: (props: Record<string, unknown>) => VNode;
  readonly props?: Record<string, unknown>;
  readonly disabled: boolean;
}

describe('TimePicker disabled and read only', () => {
  it.each<StateRow>([
    { name: 'disabled by its input', ui: picker, props: { disabled: true }, disabled: true },
    { name: 'read only by its input', ui: picker, props: { readonly: true }, disabled: false },
    { name: 'disabled by its FormField', ui: (p) => h(FormField, { disabled: true }, () => picker(p)), disabled: true },
    {
      name: 'read only by its FormField',
      ui: (p) => h(FormField, { readonly: true }, () => picker(p)),
      disabled: false,
    },
    { name: 'disabled by a fieldset', ui: (p) => h('fieldset', { disabled: true }, [picker(p)]), disabled: true },
  ])('$name', async ({ ui, props = {}, disabled }) => {
    const user = userEvent.setup();
    mountView(() => ui(props));
    await nextTick();
    await nextTick();
    expect(trigger().disabled).toBe(true);
    expect(segment('hour').hasAttribute('tabindex')).toBe(!disabled);
    expect(hiddenInput()?.disabled).toBe(disabled);
    await user.click(trigger());
    // A disabled segment takes no focus, so the key is sent to it directly.
    await fireEvent.keyDown(segment('hour'), { key: 'ArrowDown', altKey: true });
    expect(screen.queryByRole('listbox')).toBeNull();
    cleanup();
    mountView(() => ui({ ...props, open: true }));
    await nextTick();
    await nextTick();
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

const facts = [{ fact: 'readonly' }, { fact: 'disabled' }] as const;

describe.each(facts)('TimePicker in a $fact FormField', ({ fact }) => {
  const inField = (build: () => VNode): VNode => h(FormField, { [fact]: true }, build);

  it('reports no open on a trigger press and on Alt+ArrowDown', async () => {
    const host = renderPicker({ value: at(10, 0), wrap: inField });
    await nextTick();
    await host.user.click(trigger());
    await fireEvent.keyDown(segment('hour'), { key: 'ArrowDown', altKey: true });
    expect(host.opens).toEqual([]);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('reports nothing when code opens the list', async () => {
    const host = renderPicker({ value: at(10, 0), wrap: inField });
    await nextTick();
    await host.setOpened(true);
    await nextTick();
    expect(host.opens).toEqual([]);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps an unbound default-open list closed when the field is editable again', async () => {
    const locked = ref(true);
    const onOpen = vi.fn();
    mountView(() =>
      h(FormField, { [fact]: locked.value }, () => picker({ defaultOpen: true, 'onUpdate:open': onOpen })),
    );
    await nextTick();
    await nextTick();
    expect(screen.queryByRole('listbox')).toBeNull();
    locked.value = false;
    await nextTick();
    await nextTick();
    expect(trigger().disabled).toBe(false);
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

interface LockRow {
  readonly name: string;
  readonly own: { readonly readonly?: boolean; readonly disabled?: boolean };
  readonly field: { readonly readonly?: boolean; readonly disabled?: boolean };
}

const LOCKS: readonly LockRow[] = [
  { name: 'read only by its input', own: { readonly: true }, field: {} },
  { name: 'disabled by its input', own: { disabled: true }, field: {} },
  { name: 'read only by its FormField', own: {}, field: { readonly: true } },
  { name: 'disabled by its FormField', own: {}, field: { disabled: true } },
];

describe.each([
  { parent: 'a parent that follows', follows: true },
  { parent: 'a parent that keeps its own value', follows: false },
])('TimePicker closed by a lock, with $parent', ({ follows }) => {
  /** A picker in a FormField whose parent binds `open`, takes a close over or ignores it. */
  const mountParent = () => {
    const asked = ref(false);
    const lock = shallowRef<LockRow | null>(null);
    const spy = vi.fn();
    const onOpen = (open: boolean): void => {
      spy(open);
      if (follows && !open) asked.value = false;
    };
    mountView(() =>
      h(FormField, { ...lock.value?.field }, () =>
        picker({ ...lock.value?.own, open: asked.value, 'onUpdate:open': onOpen }),
      ),
    );
    const set = async (open: boolean, next: LockRow | null): Promise<void> => {
      asked.value = open;
      lock.value = next;
      await nextTick();
      await nextTick();
    };
    return { spy, set };
  };

  it.each(LOCKS)('reports nothing when open and $name arrive together', async (lock) => {
    const { spy, set } = mountParent();
    await nextTick();
    await set(true, lock);
    expect(screen.queryByRole('listbox')).toBeNull();
    // Both parents still say `true`: no close was reported.
    await set(true, null);
    expect(screen.queryByRole('listbox')).not.toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it.each(LOCKS)(
    'reports nothing when the open list turns $name, and the next close by the user once',
    async (lock) => {
      const { spy, set } = mountParent();
      await nextTick();
      await set(true, null);
      expect(screen.queryByRole('listbox')).not.toBeNull();
      expect(spy).not.toHaveBeenCalled();
      await set(true, lock);
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      await set(true, null);
      expect(spy).not.toHaveBeenCalled();
      trigger().focus();
      await userEvent.keyboard('{Escape}');
      expect(spy.mock.calls).toEqual([[false]]);
    },
  );
});

const noon: TimePickerOptionConfig = ({ value }) => ({ disabled: value.getHours() === 9 && value.getMinutes() === 0 });
const half: TimePickerOptionConfig = ({ value }) => ({ disabled: value.getMinutes() === 30 });
const none: TimePickerOptionConfig = () => ({ disabled: false });

describe('TimePicker optionConfig per level', () => {
  it.each(LEVELS)('reads the optionConfig of the %s level', async (level) => {
    const set = setAt(level, { app: noon, provider: half, instance: none });
    const expected = { default: [], 'app-wide': ['9:00 AM'], 'per-component': ['9:30 AM'], instance: [] };
    const user = userEvent.setup();
    mountView(
      withLevels<TimePickerConfig>({
        componentKey: 'timePicker',
        provide: provideTimePickerConfig,
        app: set.app ? { optionConfig: set.app } : undefined,
        provider: set.provider ? { optionConfig: set.provider } : undefined,
        content: () => [picker({ min: '09:00', max: '10:00', optionConfig: set.instance })],
      }),
    );
    await user.click(trigger());
    const options = await screen.findAllByRole('option');
    expect(options.filter((o) => o.hasAttribute('data-disabled')).map((o) => o.textContent.trim())).toEqual(
      expected[level],
    );
  });
});

describe('TimePicker list cost, day and tab stop', () => {
  it('asks optionConfig nothing while closed, also after a value or a prop change', async () => {
    const optionConfig = vi.fn(half);
    const host = renderPicker({ props: { optionConfig } });
    await host.setValue(at(10, 0));
    await host.setProps({ optionConfig, interval: '15m' });
    expect(optionConfig).not.toHaveBeenCalled();
    await openFromTrigger(host);
    expect(optionConfig).toHaveBeenCalled();
  });

  it('gives optionConfig a Date on the day of the value', async () => {
    const optionConfig = vi.fn(none);
    const host = renderPicker({ value: at(10, 0), props: { optionConfig } });
    await openFromTrigger(host);
    const { value } = must(optionConfig.mock.calls[0])[0];
    expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([2026, 11, 5]);
  });

  it('renders a content that is no tab stop, whatever the author writes', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(TimePickerRoot, { 'aria-label': 'Start', locale: 'en-US' }, () => [
        h(TimePickerField),
        h(TimePickerTrigger),
        h(TimePickerContent, { tabindex: 0 }),
      ]),
    );
    await user.click(trigger());
    expect((await screen.findByRole('listbox')).getAttribute('tabindex')).toBe('-1');
  });
});

/** A picker whose trigger is rendered by `triggerNode`. */
const custom = (triggerNode: () => VNode, props: Record<string, unknown> = {}): VNode =>
  h(TimePickerRoot, { 'aria-label': 'Start', locale: 'en-US', min: '09:00', max: '10:00', ...props }, () => [
    h(TimePickerField),
    triggerNode(),
    h(TimePickerContent),
  ]);
const asDiv = (): VNode => h(TimePickerTrigger, { as: 'div' });
const asChild = (): VNode => h(TimePickerTrigger, { asChild: true }, () => h('div', 'Pick'));
const element = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-time-picker__trigger'));

describe('TimePickerTrigger on a replaced element', () => {
  it('with as="div" is a combobox with tabindex 0, without type and disabled', () => {
    mountView(() => custom(asDiv));
    expect(element().tagName).toBe('DIV');
    expect(element().getAttribute('role')).toBe('combobox');
    expect(element().getAttribute('tabindex')).toBe('0');
    expect(element().hasAttribute('type')).toBe(false);
    expect(element().hasAttribute('disabled')).toBe(false);
  });

  it.each([
    { name: 'disabled', props: { disabled: true } },
    { name: 'read only', props: { readonly: true } },
  ])('with as="div" is -1 with aria-disabled while $name', ({ props }) => {
    mountView(() => custom(asDiv, props));
    expect(element().getAttribute('tabindex')).toBe('-1');
    expect(element().getAttribute('aria-disabled')).toBe('true');
    expect(element().hasAttribute('disabled')).toBe(false);
  });

  it('with asChild keeps the semantics of the child', () => {
    mountView(() => custom(() => h(TimePickerTrigger, { asChild: true }, () => h('a', { href: '#t' }, 'Pick'))));
    expect(element().tagName).toBe('A');
    expect(element().hasAttribute('type')).toBe(false);
    expect(element().hasAttribute('tabindex')).toBe(false);
  });

  const renderings = [
    { rendering: 'as', node: asDiv },
    { rendering: 'asChild', node: asChild },
  ];
  const ways = [
    { way: 'Enter', keys: '{Enter}' },
    { way: 'Space', keys: ' ' },
    { way: 'a press', keys: null },
  ];
  const rows = renderings.flatMap((r) => ways.map((w) => ({ ...r, ...w })));

  const use = async (keys: string | null): Promise<void> => {
    const user = userEvent.setup();
    if (keys === null) await user.click(element());
    else {
      // A `div` child of `asChild` has no tab stop of its own: the event goes to it directly.
      element().setAttribute('tabindex', element().getAttribute('tabindex') ?? '-1');
      element().focus();
      await user.keyboard(keys);
    }
  };

  it.each(rows)('with $rendering opens with $way', async ({ node, keys }) => {
    mountView(() => custom(node));
    await use(keys);
    expect(await screen.findByRole('listbox')).toBeTruthy();
  });

  it.each(rows)('with $rendering does nothing on $way while disabled', async ({ node, keys }) => {
    mountView(() => custom(node, { disabled: true }));
    await use(keys);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it.each([
    { name: 'Enter', keys: '{Enter}' },
    { name: 'Space', keys: ' ' },
  ])('with as="div" reports no open on $name in a disabled FormField', async ({ keys }) => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    mountView(() => h(FormField, { disabled: true }, () => custom(asDiv, { 'onUpdate:open': onOpen })));
    await nextTick();
    element().focus();
    expect(document.activeElement).toBe(element());
    await user.keyboard(keys);
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('moves focus off the trigger when it turns read only and shows it, without a report', async () => {
    const onBlur = vi.fn();
    const host = renderPicker({ props: { onBlur } });
    await openFromTrigger(host);
    trigger().focus();
    const focus = vi.spyOn(segment('hour'), 'focus');
    await host.setProps({ readonly: true, onBlur });
    expect(focused()).toBe(segment('hour'));
    expect(focus.mock.calls).toEqual([[{ focusVisible: true }]]);
    expect(host.opens).toEqual([true]);
    expect(onBlur).not.toHaveBeenCalled();
  });
});
