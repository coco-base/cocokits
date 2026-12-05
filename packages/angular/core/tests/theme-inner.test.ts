import { Component, Directive, forwardRef, inject, input, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { defineAnatomy, defineThemeConfig, type ThemeOptionValues } from '@cocokits/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CckAttrs,
  itemThemeAttrs,
  provideCckTheme,
  provideInnerThemeOptions,
  provideThemeOptions,
  themeAttrs,
} from '../src/index';

const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    box: {
      size: { attrName: 'size', values: ['sm', 'md', 'lg'], default: 'md' },
      tone: { attrName: 'tone', values: ['holiday', 'plain'], default: 'plain', partNames: ['item'] },
    },
  },
});

const anatomy = defineAnatomy({
  block: 'box',
  parts: {
    root: { name: 'Root', description: 'The host.' },
    item: { name: 'Item', description: 'One item.' },
  },
});

/** The base component: its own theme directive is `InnerTheme`. */
@Directive({ selector: '[innerBox]' })
class InnerBox {
  readonly attrs = themeAttrs(anatomy);
}

@Directive({
  selector: '[innerBox]',
  providers: [
    provideThemeOptions(
      'box',
      forwardRef(() => InnerTheme),
      (theme: InnerTheme) => ({ size: theme.size }),
    ),
  ],
})
class InnerTheme {
  readonly size = input<'sm' | 'md' | 'lg' | null>();
}

/** The themed host that gives `size` to the base component it renders. */
@Component({
  selector: 'themed-host',
  imports: [InnerBox, InnerTheme],
  providers: [
    provideInnerThemeOptions(() => {
      const host = inject(ThemedHost);
      return { box: { size: host.size } };
    }),
  ],
  template: `<div innerBox data-testid="inner" [size]="ownSize()"></div>`,
})
class ThemedHost {
  readonly size = signal<'sm' | 'md' | 'lg' | null | undefined>('lg');
  readonly ownSize = input<'sm' | 'md' | 'lg' | null | undefined>(undefined);
}

const size = (): string | null => screen.getByTestId('inner').getAttribute('data-size');

describe('provideInnerThemeOptions', () => {
  const rows: readonly {
    readonly name: string;
    readonly own?: 'sm';
    readonly override?: 'sm';
    readonly size: string | null;
  }[] = [
    { name: 'the inner value over the theme default', size: 'lg' },
    { name: 'the own directive value over the inner value', own: 'sm', size: 'sm' },
    { name: 'the inner value over the provider override', override: 'sm', size: 'lg' },
    { name: 'the own directive value over both', own: 'sm', override: 'sm', size: 'sm' },
  ];

  it.each(rows)('$name', async ({ own, override, size: expected }) => {
    await render(ThemedHost, {
      inputs: { ownSize: own },
      providers: [provideCckTheme(themeConfig, override ? { box: { size: override } } : {})],
    });
    expect(size()).toBe(expected);
  });

  it('updates the attribute when the signal changes, and removes it for null', async () => {
    const { fixture } = await render(ThemedHost, { providers: [provideCckTheme(themeConfig)] });
    expect(size()).toBe('lg');
    fixture.componentInstance.size.set('sm');
    await fixture.whenStable();
    expect(size()).toBe('sm');
    fixture.componentInstance.size.set(null);
    await fixture.whenStable();
    expect(size()).toBeNull();
    fixture.componentInstance.size.set(undefined);
    await fixture.whenStable();
    expect(size()).toBe('md');
  });

  it('gives a value only to the component it names', async () => {
    @Component({
      selector: 'other-host',
      imports: [InnerBox],
      providers: [provideInnerThemeOptions(() => ({ other: { size: signal('lg') } }))],
      template: `<div innerBox data-testid="inner"></div>`,
    })
    class OtherHost {
      readonly marker = true;
    }
    await render(OtherHost, { providers: [provideCckTheme(themeConfig)] });
    expect(size()).toBe('md');
  });

  it('uses the nearest provider that names the component, and falls back to one above', async () => {
    @Component({
      selector: 'two-levels',
      imports: [InnerBox],
      providers: [provideInnerThemeOptions(() => ({ other: { size: signal('sm') } }))],
      template: `<div innerBox data-testid="inner"></div>`,
    })
    class TwoLevels {
      readonly marker = true;
    }
    await render(TwoLevels, {
      providers: [provideCckTheme(themeConfig), provideInnerThemeOptions(() => ({ box: { size: signal('lg') } }))],
    });
    expect(size()).toBe('lg');
  });
});

@Component({
  selector: 'item-list',
  imports: [CckAttrs],
  template: `<i data-testid="item" [cckAttrs]="item('item', values())"></i>`,
})
class ItemList {
  readonly values = signal<ThemeOptionValues>({ tone: 'holiday' });
  protected readonly item = itemThemeAttrs(anatomy);
}

const toneOf = (): string | null => screen.getByTestId('item').getAttribute('data-tone');

describe('itemThemeAttrs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a declared value on the item part', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(ItemList, { providers: [provideCckTheme(themeConfig)] });
    expect(toneOf()).toBe('holiday');
    expect(errors).not.toHaveBeenCalled();
  });

  it('renders nothing for an undeclared value, and reports it once however often it renders', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { fixture } = await render(ItemList, { providers: [provideCckTheme(themeConfig)] });
    fixture.componentInstance.values.set({ tone: 'party' });
    await fixture.whenStable();
    expect(toneOf()).toBe('plain');
    fixture.componentInstance.values.set({ tone: 'party', other: 1 as never });
    await fixture.whenStable();
    expect(errors.mock.calls.filter(([message]) => String(message).startsWith('CocoKits:'))).toHaveLength(1);
  });

  it('removes the attribute for null', async () => {
    const { fixture } = await render(ItemList, { providers: [provideCckTheme(themeConfig)] });
    fixture.componentInstance.values.set({ tone: null });
    await fixture.whenStable();
    expect(toneOf()).toBeNull();
  });

  it('renders nothing without a theme', async () => {
    await render(ItemList);
    expect(toneOf()).toBeNull();
  });

  it('lets the item value win over the provider override', async () => {
    await render(ItemList, { providers: [provideCckTheme(themeConfig, { box: { tone: 'plain' } })] });
    expect(toneOf()).toBe('holiday');
  });
});
