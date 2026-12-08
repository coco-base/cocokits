// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateFieldRoot as BaseDateFieldRoot } from '@cocokits/vue/date-field';
import { TimeFieldRoot as BaseTimeFieldRoot } from '@cocokits/vue/time-field';
import { ThemeProvider } from '@cocokits/vue-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { DateFieldInput, DateFieldRoot, TimeFieldRoot } from '../src/index';
import { themed } from './helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const root = (): HTMLElement => screen.getByTestId('root');

type Props = Record<string, unknown>;
interface Row {
  readonly name: 'date-field' | 'time-field';
  readonly vnode: (props: Props) => VNode;
  readonly baseVnode: (props: Props) => VNode;
}

const rows: readonly Row[] = [
  {
    name: 'date-field',
    vnode: (props) => h(DateFieldRoot as Component, { 'data-testid': 'root', ariaLabel: 'Birthday', ...props }),
    baseVnode: (props) => h(BaseDateFieldRoot, { 'data-testid': 'root', ariaLabel: 'Birthday', ...props }),
  },
  {
    name: 'time-field',
    vnode: (props) => h(TimeFieldRoot as Component, { 'data-testid': 'root', ariaLabel: 'Start', ...props }),
    baseVnode: (props) => h(BaseTimeFieldRoot, { 'data-testid': 'root', ariaLabel: 'Start', ...props }),
  },
];

describe.each(rows)('theme $name', ({ name, vnode, baseVnode }) => {
  const values = cocokitsThemeConfig.components[name].size.values;
  const overrides = { [name]: { size: 'lg' } };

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

  it('renders the segments of the base and logs nothing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(themed(() => vnode({})));
    expect(root().querySelectorAll('[role="spinbutton"]').length).toBeGreaterThan(0);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('theme DateFieldRoot value and slot', () => {
  it('shows the segments of a bound value', () => {
    const value = ref<Date | null>(new Date(2026, 11, 5));
    render(
      themed(() =>
        h(DateFieldRoot, {
          'data-testid': 'root',
          ariaLabel: 'Birthday',
          modelValue: value.value,
          'onUpdate:modelValue': (next: Date | null) => {
            value.value = next;
          },
        }),
      ),
    );
    expect(screen.getAllByRole('spinbutton')).toHaveLength(3);
  });

  it('starts from default-value when no model is bound', () => {
    render(
      themed(() => h(DateFieldRoot, { 'data-testid': 'root', ariaLabel: 'Birthday', defaultValue: '2026-12-05' })),
    );
    expect(root().textContent).toContain('2026');
  });

  it('gives the segments to a slot and renders them with the base DateFieldInput', () => {
    render(
      themed(() =>
        h(
          DateFieldRoot,
          { 'data-testid': 'root', ariaLabel: 'Birthday' },
          {
            default: ({ segments }: { segments: readonly { part: never; id: string }[] }) =>
              segments.map((s) => h(DateFieldInput, { key: s.id, part: s.part, segmentId: s.id })),
          },
        ),
      ),
    );
    expect(screen.getAllByRole('spinbutton')).toHaveLength(3);
  });

  it('exposes focus and the element through the ref', () => {
    const field = ref<{ focus(): void; readonly element: Element | null } | null>(null);
    render(themed(() => h(DateFieldRoot, { 'data-testid': 'root', ariaLabel: 'Birthday', ref: field })));
    field.value?.focus();
    expect(field.value?.element).toBe(root());
    expect(document.activeElement).toBe(screen.getAllByRole('spinbutton')[0]);
  });
});
