import { Component, signal, viewChild } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { fireEvent, render, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CCK_TOOLTIP_CONFIG,
  CckTooltip,
  CckTooltipImports,
  provideCckTooltipConfig,
  type CckTooltipConfig,
} from '../index';
import type { startOverlayPosition } from '@cocokits/cdk/positioning';
import { stubOverlayApis } from './overlay-stubs';
import { bubble, closed, opened } from './queries';

type PositionOptions = Parameters<typeof startOverlayPosition>[0];
const start = vi.hoisted(() => vi.fn());
vi.mock('@cocokits/cdk/positioning', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@cocokits/cdk/positioning')>();
  return {
    ...actual,
    startOverlayPosition: (options: PositionOptions) => {
      start(options);
      return actual.startOverlayPosition(options);
    },
  };
});

@Component({
  imports: [...CckTooltipImports],
  template: `<button
    cckTooltip="Hint"
    id="host"
    [cckTooltipShowDelay]="showDelay()"
    [cckTooltipHideDelay]="hideDelay()"
    [cckTooltipPositionAtOrigin]="positionAtOrigin()"
    [cckTooltipSide]="side()"
    [cckTooltipAlign]="align()"
  >
    x
  </button>`,
})
class Host {
  readonly tooltip = viewChild.required(CckTooltip);
  readonly showDelay = signal<number | undefined>(undefined);
  readonly hideDelay = signal<number | undefined>(undefined);
  readonly positionAtOrigin = signal<boolean | undefined>(undefined);
  readonly side = signal<'top' | 'bottom' | undefined>(undefined);
  readonly align = signal<'start' | 'end' | undefined>(undefined);
}

beforeEach(() => {
  start.mockClear();
  stubOverlayApis();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const provider = (config: CckTooltipConfig): unknown => provideCckTooltipConfig(config);
const appWide = (config: CckTooltipConfig): unknown => provideCckConfig({ tooltip: config });

async function elapse(ms: number, fixture: { whenStable: () => Promise<unknown> }): Promise<void> {
  vi.advanceTimersByTime(ms);
  await fixture.whenStable();
}

describe('Tooltip showDelay by level', () => {
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly instance?: number;
    readonly delay: number;
  }[] = [
    { name: 'built-in default', providers: [], delay: 0 },
    { name: 'app-wide key', providers: [appWide({ showDelay: 50 })], delay: 50 },
    {
      name: 'per-component provider over app-wide',
      providers: [appWide({ showDelay: 50 }), provider({ showDelay: 30 })],
      delay: 30,
    },
    {
      name: 'raw token value over app-wide',
      providers: [appWide({ showDelay: 50 }), { provide: CCK_TOOLTIP_CONFIG, useValue: { showDelay: 20 } }],
      delay: 20,
    },
    { name: 'instance over the provider', providers: [provider({ showDelay: 30 })], instance: 10, delay: 10 },
  ];

  it.each(rows)('$name', async ({ providers, instance, delay }) => {
    const { fixture } = await render(Host, { providers: providers as never[] });
    fixture.componentInstance.showDelay.set(instance);
    await fixture.whenStable();
    fixture.componentInstance.tooltip().show();
    if (delay > 0) {
      await elapse(delay - 1, fixture);
      expect(bubble()).toBeNull();
      await elapse(1, fixture);
    } else {
      await elapse(0, fixture);
    }
    await opened();
  });
});

describe('Tooltip side and align by level', () => {
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly side?: 'top' | 'bottom';
    readonly align?: 'start' | 'end';
    readonly expected: readonly [string, string];
  }[] = [
    { name: 'built-in defaults', providers: [], expected: ['top', 'center'] },
    { name: 'app-wide key', providers: [appWide({ side: 'bottom', align: 'start' })], expected: ['bottom', 'start'] },
    {
      name: 'provider over app-wide',
      providers: [appWide({ side: 'bottom' }), provider({ side: 'top' })],
      expected: ['top', 'center'],
    },
    {
      name: 'instance over provider',
      providers: [provider({ side: 'bottom', align: 'start' })],
      side: 'top',
      expected: ['top', 'start'],
    },
    {
      name: 'align input over provider',
      providers: [provider({ align: 'start' })],
      align: 'end',
      expected: ['top', 'end'],
    },
    {
      name: 'align input over app-wide key',
      providers: [appWide({ align: 'start' })],
      align: 'end',
      expected: ['top', 'end'],
    },
  ];

  it.each(rows)('$name', async ({ providers, side, align, expected }) => {
    const { fixture } = await render(Host, { providers: providers as never[] });
    fixture.componentInstance.side.set(side);
    fixture.componentInstance.align.set(align);
    await fixture.whenStable();
    fixture.componentInstance.tooltip().show(0);
    await elapse(0, fixture);
    await waitFor(() => {
      expect(bubble()?.getAttribute('data-side')).toBe(expected[0]);
    });
    expect(bubble()?.getAttribute('data-align')).toBe(expected[1]);
  });
});

describe('Tooltip config merge', () => {
  it('keeps hideDelay 0 when only showDelay is provided', async () => {
    const { fixture } = await render(Host, { providers: [provider({ showDelay: 400 }) as never] });
    fixture.componentInstance.tooltip().show(0);
    await elapse(0, fixture);
    await opened();
    fixture.componentInstance.tooltip().hide();
    await elapse(0, fixture);
    await closed();
  });

  it('merges a nested provider key by key over the one above', async () => {
    @Component({
      imports: [...CckTooltipImports],
      providers: [provideCckTooltipConfig({ side: 'bottom' })],
      template: `<button cckTooltip="Hint">x</button>`,
    })
    class Inner {
      readonly tooltip = viewChild.required(CckTooltip);
    }
    const { fixture } = await render(Inner, { providers: [provider({ align: 'start' }) as never] });
    fixture.componentInstance.tooltip().show(0);
    await elapse(0, fixture);
    await waitFor(() => {
      expect(bubble()?.getAttribute('data-side')).toBe('bottom');
    });
    expect(bubble()?.getAttribute('data-align')).toBe('start');
  });

  it('follows a Signal config', async () => {
    const config = signal<CckTooltipConfig>({ side: 'bottom' });
    const { fixture } = await render(Host, { providers: [provideCckTooltipConfig(config) as never] });
    config.set({ side: 'top' });
    await fixture.whenStable();
    fixture.componentInstance.tooltip().show(0);
    await elapse(0, fixture);
    await waitFor(() => {
      expect(bubble()?.getAttribute('data-side')).toBe('top');
    });
  });
});

const pointer = (): ReturnType<typeof userEvent.setup> =>
  userEvent.setup({ delay: null, advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
const trigger = (): HTMLElement => {
  const element = document.getElementById('host');
  if (!element) throw new Error('the host is not rendered');
  return element;
};

describe('Tooltip hideDelay by level: the close after the pointer leaves', () => {
  /** `wait` is the time from the pointer leaving to the close; the built-in interactivity keeps it at 100 or more. */
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly instance?: number;
    readonly wait: number;
  }[] = [
    { name: 'built-in default: the interactivity floor', providers: [], wait: 100 },
    { name: 'app-wide key', providers: [appWide({ hideDelay: 300 })], wait: 300 },
    {
      name: 'per-component provider over app-wide',
      providers: [appWide({ hideDelay: 300 }), provider({ hideDelay: 250 })],
      wait: 250,
    },
    { name: 'instance over the provider', providers: [provider({ hideDelay: 250 })], instance: 400, wait: 400 },
  ];

  it.each(rows)('$name', async ({ providers, instance, wait }) => {
    const user = pointer();
    const { fixture } = await render(Host, { providers: providers as never[] });
    fixture.componentInstance.hideDelay.set(instance);
    await fixture.whenStable();
    await user.hover(trigger());
    await opened();
    await user.unhover(trigger());
    await elapse(wait - 1, fixture);
    expect(bubble()).not.toBeNull();
    await elapse(1, fixture);
    await closed();
  });
});

describe('Tooltip disableTooltipInteractivity by level: the close after the pointer leaves', () => {
  const rows: readonly { readonly name: string; readonly providers: unknown[]; readonly wait: number }[] = [
    { name: 'built-in default keeps the content hoverable', providers: [], wait: 100 },
    { name: 'app-wide key', providers: [appWide({ disableTooltipInteractivity: true })], wait: 0 },
    {
      name: 'provider over app-wide: false',
      providers: [appWide({ disableTooltipInteractivity: true }), provider({ disableTooltipInteractivity: false })],
      wait: 100,
    },
    {
      name: 'provider over app-wide: true',
      providers: [appWide({ disableTooltipInteractivity: false }), provider({ disableTooltipInteractivity: true })],
      wait: 0,
    },
  ];

  it.each(rows)('$name', async ({ providers, wait }) => {
    const user = pointer();
    const { fixture } = await render(Host, { providers: providers as never[] });
    await user.hover(trigger());
    await opened();
    await user.unhover(trigger());
    if (wait > 0) {
      await elapse(wait - 1, fixture);
      expect(bubble()).not.toBeNull();
    }
    await elapse(wait > 0 ? 1 : 0, fixture);
    await closed();
  });
});

describe('Tooltip positionAtOrigin by level: the anchor of a pointer-opened tooltip', () => {
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly instance?: boolean;
    readonly atPoint: boolean;
  }[] = [
    { name: 'built-in default: the trigger', providers: [], atPoint: false },
    { name: 'app-wide key', providers: [appWide({ positionAtOrigin: true })], atPoint: true },
    {
      name: 'provider over app-wide',
      providers: [appWide({ positionAtOrigin: true }), provider({ positionAtOrigin: false })],
      atPoint: false,
    },
    {
      name: 'instance over the provider',
      providers: [provider({ positionAtOrigin: false })],
      instance: true,
      atPoint: true,
    },
  ];

  it.each(rows)('$name', async ({ providers, instance, atPoint }) => {
    const { fixture } = await render(Host, { providers: providers as never[] });
    fixture.componentInstance.positionAtOrigin.set(instance);
    await fixture.whenStable();
    const event = new MouseEvent('pointerenter', { clientX: 40, clientY: 60 });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    fireEvent(trigger(), event);
    await elapse(0, fixture);
    await opened();
    const anchor = (start.mock.lastCall?.[0] as PositionOptions).getAnchor();
    if (atPoint) expect(anchor?.getBoundingClientRect()).toMatchObject({ x: 40, y: 60, width: 0, height: 0 });
    else expect(anchor).toBe(trigger());
  });
});
