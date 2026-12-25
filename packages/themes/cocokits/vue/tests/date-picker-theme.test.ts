// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DatePickerRoot as BaseDatePickerRoot,
  DateRangePickerRoot as BaseDateRangePickerRoot,
} from '@cocokits/vue/date-picker';
import { ThemeProvider } from '@cocokits/vue-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import {
  DatePickerField,
  DatePickerRoot,
  DatePickerTrigger,
  DatePickerTriggerIcon,
  DateRangePickerRoot,
  FormField,
} from '../src/index';
import { themed } from './helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const root = (): HTMLElement => screen.getByTestId('root');

type Props = Record<string, unknown>;
interface Row {
  readonly name: string;
  readonly vnode: (props: Props) => VNode;
  readonly baseVnode: (props: Props) => VNode;
}

const rows: readonly Row[] = [
  {
    name: 'Date picker',
    vnode: (props) => h(DatePickerRoot as Component, { 'data-testid': 'root', ariaLabel: 'Birthday', ...props }),
    baseVnode: (props) => h(BaseDatePickerRoot, { 'data-testid': 'root', ariaLabel: 'Birthday', ...props }),
  },
  {
    name: 'Date range picker',
    vnode: (props) => h(DateRangePickerRoot as Component, { 'data-testid': 'root', ariaLabel: 'Trip', ...props }),
    baseVnode: (props) => h(BaseDateRangePickerRoot, { 'data-testid': 'root', ariaLabel: 'Trip', ...props }),
  },
];

describe.each(rows)('theme of the $name', ({ vnode, baseVnode }) => {
  const values = cocokitsThemeConfig.components['date-picker'].size.values;
  const overrides = { 'date-picker': { size: 'lg' } };

  it('renders the config default on the root', () => {
    render(themed(() => vnode({})));
    expect(root().getAttribute('data-size')).toBe('md');
  });

  it.each(values)('moves data-size to %s', (value) => {
    render(themed(() => vnode({ size: value })));
    expect(root().getAttribute('data-size')).toBe(value);
  });

  it('removes the attribute with null', () => {
    render(themed(() => vnode({ size: null })));
    expect(root().hasAttribute('data-size')).toBe(false);
  });

  it('lets a provider override win over the default and the own prop over the override', () => {
    render(() => h(ThemeProvider, { themeConfig: cocokitsThemeConfig, overrides }, () => vnode({})));
    expect(root().getAttribute('data-size')).toBe('lg');
    cleanup();
    render(() => h(ThemeProvider, { themeConfig: cocokitsThemeConfig, overrides }, () => vnode({ size: 'sm' })));
    expect(root().getAttribute('data-size')).toBe('sm');
  });

  it('updates a mounted root: value, null, then undefined restores the default', async () => {
    const size = ref<string | null | undefined>('lg');
    render(themed(() => vnode({ size: size.value })));
    const element = root();
    size.value = null;
    await nextTick();
    expect(root()).toBe(element);
    expect(element.hasAttribute('data-size')).toBe(false);
    size.value = undefined;
    await nextTick();
    expect(element.getAttribute('data-size')).toBe('md');
  });

  it('renders no theme data-* for a base without a theme provider', () => {
    render(() => baseVnode({}));
    expect(root().hasAttribute('data-size')).toBe(false);
  });

  it('draws the default layout of the base and logs nothing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(themed(() => vnode({})));
    expect(root().querySelectorAll('[role="spinbutton"]').length).toBeGreaterThan(0);
    expect(root().querySelector('.cck-date-picker__trigger')).not.toBeNull();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('theme DatePickerRoot value, slot and trigger icon', () => {
  it('shows the segments of a bound value and starts from default-value when no model is bound', () => {
    const value = ref<Date | null>(new Date(2026, 11, 5));
    render(
      themed(() =>
        h(DatePickerRoot, {
          'data-testid': 'root',
          ariaLabel: 'Birthday',
          modelValue: value.value,
          'onUpdate:modelValue': (next: Date | null) => {
            value.value = next;
          },
        }),
      ),
    );
    expect(root().textContent).toContain('2026');
    cleanup();
    render(
      themed(() => h(DatePickerRoot, { 'data-testid': 'root', ariaLabel: 'Birthday', defaultValue: '2026-11-04' })),
    );
    expect(root().textContent).toContain('2026');
  });

  it('draws the theme calendar icon in the default layout', () => {
    render(themed(() => h(DatePickerRoot as Component, { 'data-testid': 'root', ariaLabel: 'Birthday' })));
    const icon = root().querySelector('.cck-date-picker__trigger-icon .cck-svg-icon');
    expect(icon?.getAttribute('data-icon')).toBe('calendar');
  });

  it('draws the own content of the author instead of the theme icon, composed in the slot', () => {
    render(
      themed(() =>
        h(DatePickerRoot as Component, { 'data-testid': 'root', ariaLabel: 'Birthday' }, () => [
          h(DatePickerField),
          h(DatePickerTrigger, () => h(DatePickerTriggerIcon, () => h('b', { class: 'own-icon' }, '?'))),
        ]),
      ),
    );
    const part = root().querySelector('.cck-date-picker__trigger-icon');
    expect(part?.querySelector('.own-icon')).not.toBeNull();
    expect(part?.querySelector('.cck-svg-icon')).toBeNull();
  });

  it('names the calendar icon in the theme config', () => {
    expect(cocokitsThemeConfig.components['date-picker'].icons).toEqual({ triggerIcon: 'calendar' });
  });

  it('takes the size of the FormField around it', () => {
    render(
      themed(() =>
        h(FormField as Component, { size: 'sm' }, () =>
          h(DatePickerRoot as Component, { 'data-testid': 'root', ariaLabel: 'Birthday' }),
        ),
      ),
    );
    expect(root().getAttribute('data-size')).toBe('sm');
  });
});

describe('minView of the themed Date picker', () => {
  it('reaches the base picker: a month picker shows no day segment', () => {
    render(
      themed(() =>
        h(DatePickerRoot as Component, {
          'data-testid': 'root',
          ariaLabel: 'Card expiry',
          locale: 'en-US',
          minView: 'month',
          defaultValue: new Date(2026, 11, 5),
        }),
      ),
    );
    expect(screen.getAllByRole('spinbutton').map((element) => element.textContent)).toEqual(['12', '2026']);
  });
});

describe.each(rows)('methods of the themed $name', ({ name, vnode }) => {
  const value = name === 'Date picker' ? '2026-12-05' : { start: '2026-12-05', end: '2026-12-09' };
  interface Handle {
    focus(options?: FocusOptions): void;
    reset(): void;
  }

  it('focus() focuses the first segment', async () => {
    const handle = ref<Handle | null>(null);
    render(themed(() => vnode({ ref: handle, locale: 'en-US' })));
    await nextTick();
    handle.value?.focus();
    expect(document.activeElement).toBe(screen.getAllByRole('spinbutton')[0]);
  });

  it('reset() clears touched and dirty and emits nothing', async () => {
    const handle = ref<Handle | null>(null);
    const onValue = vi.fn();
    render(themed(() => vnode({ ref: handle, locale: 'en-US', defaultValue: value, 'onUpdate:modelValue': onValue })));
    const [month] = screen.getAllByRole('spinbutton');
    month.focus();
    await fireEvent.keyDown(month, { key: 'ArrowUp' });
    month.blur();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-dirty')).toBe(true);
    onValue.mockClear();
    handle.value?.reset();
    await nextTick();
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(root().hasAttribute('data-dirty')).toBe(false);
    expect(onValue).not.toHaveBeenCalled();
  });
});
