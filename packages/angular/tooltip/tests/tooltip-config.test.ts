import { Component, signal, viewChild } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render, waitFor } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CCK_TOOLTIP_CONFIG,
  CckTooltip,
  CckTooltipImports,
  provideCckTooltipConfig,
  type CckTooltipConfig,
} from '../index';
import { stubOverlayApis } from './overlay-stubs';
import { bubble, closed, opened } from './queries';

@Component({
  imports: [...CckTooltipImports],
  template: `<button
    cckTooltip="Hint"
    [cckTooltipShowDelay]="showDelay()"
    [cckTooltipSide]="side()"
    [cckTooltipAlign]="align()"
  >
    x
  </button>`,
})
class Host {
  readonly tooltip = viewChild.required(CckTooltip);
  readonly showDelay = signal<number | undefined>(undefined);
  readonly side = signal<'top' | 'bottom' | undefined>(undefined);
  readonly align = signal<'start' | 'end' | undefined>(undefined);
}

beforeEach(() => {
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
  ];

  it.each(rows)('$name', async ({ providers, side, expected }) => {
    const { fixture } = await render(Host, { providers: providers as never[] });
    fixture.componentInstance.side.set(side);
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
