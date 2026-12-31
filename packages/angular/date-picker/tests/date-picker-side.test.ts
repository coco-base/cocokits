import { computed, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideCckConfig } from '@cocokits/angular-core';
import { provideCckPopoverConfig } from '@cocokits/angular/popover';
import { CckDatePickerImports } from '../index';
import { frames, stubOverlayApis, trigger } from './fixtures';

/** jsdom has no layout, so the tests read what the positioning module is asked for. */
const start = vi.hoisted(() => vi.fn());
vi.mock('@cocokits/cdk/positioning', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@cocokits/cdk/positioning')>();
  return {
    ...actual,
    startOverlayPosition: (options: Parameters<typeof actual.startOverlayPosition>[0]) => {
      start(options);
      return actual.startOverlayPosition(options);
    },
  };
});

const imports = [...CckDatePickerImports];

beforeEach(() => {
  start.mockClear();
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const openPopup = async (): Promise<void> => {
  await userEvent.setup().click(trigger());
  await frames();
};
const asked = (): unknown => start.mock.lastCall?.[0];

describe.each(['cck-date-picker', 'cck-date-range-picker'])('%s: the side of the popup', (tag) => {
  const app = [provideCckConfig({ popover: { side: 'top' } })];

  it('is the side of the app-wide Popover config', async () => {
    await render(`<${tag} aria-label="Visit" />`, { imports, providers: app });
    await openPopup();
    expect(asked()).toMatchObject({ side: 'top' });
  });

  it('is the side of the nearest Popover config over the app-wide one', async () => {
    const providers = [...app, provideCckPopoverConfig({ side: 'right' })];
    await render(`<${tag} aria-label="Visit" />`, { imports, providers });
    await openPopup();
    expect(asked()).toMatchObject({ side: 'right' });
  });

  it('is the side of the picker over the config', async () => {
    await render(`<${tag} aria-label="Visit" side="bottom" />`, { imports, providers: app });
    await openPopup();
    expect(asked()).toMatchObject({ side: 'bottom' });
  });

  it('is bottom without both', async () => {
    await render(`<${tag} aria-label="Visit" />`, { imports });
    await openPopup();
    expect(asked()).toMatchObject({ side: 'bottom' });
  });

  it('follows a config that changes', async () => {
    const side = signal<'top' | 'bottom'>('bottom');
    const providers = [provideCckConfig(computed(() => ({ popover: { side: side() } })))];
    await render(`<${tag} aria-label="Visit" />`, { imports, providers });
    await openPopup();
    side.set('top');
    await frames();
    expect(asked()).toMatchObject({ side: 'top' });
  });

  it('does not take the align of the config', async () => {
    const providers = [provideCckConfig({ popover: { align: 'end' } })];
    await render(`<${tag} aria-label="Visit" />`, { imports, providers });
    await openPopup();
    expect(asked()).toMatchObject({ align: 'start' });
  });
});
