// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { stubLayout } from '../../internal/tests/stub-layout';
import { providing } from '../../internal/tests/config-levels';
import { TooltipContent, TooltipProvider, TooltipRoot, TooltipTrigger } from '../index';
import { elapse, isOpen, mountView, setup, shownContent, stubOverlayBrowser, tooltipView, trigger } from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  Reflect.set(globalThis, 'jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Reflect.deleteProperty(globalThis, 'jest');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Props = Record<string, unknown>;
type Tree = () => VNode[];

/** The tooltip inside an optional app-wide `tooltip` config and a chain of providers, the outer one first. */
function tree(options: { app?: Props; providers?: readonly Props[]; root?: Props; content?: Props }): Tree {
  const inner = tooltipView({ rootProps: options.root ?? {}, contentProps: options.content ?? {} });
  const nested = (options.providers ?? []).reduceRight<() => VNode[]>(
    (content, props) => () => [h(TooltipProvider, props, content)],
    inner,
  );
  const { app } = options;
  return app
    ? () => [
        providing(() => {
          provideConfig({ tooltip: app });
        }, nested),
      ]
    : nested;
}

describe('Tooltip delayDuration levels', () => {
  it.each([
    { level: 'default', delay: 700, options: {} },
    { level: 'app-wide', delay: 100, options: { app: { delayDuration: 100 } } },
    {
      level: 'outer provider over app-wide',
      delay: 300,
      options: { app: { delayDuration: 100 }, providers: [{ delayDuration: 300 }] },
    },
    {
      level: 'nearest provider over the outer one',
      delay: 200,
      options: { app: { delayDuration: 100 }, providers: [{ delayDuration: 300 }, { delayDuration: 200 }] },
    },
    {
      level: 'outer provider when the nearest sets none',
      delay: 300,
      options: { app: { delayDuration: 100 }, providers: [{ delayDuration: 300 }, {}] },
    },
    {
      level: 'app-wide when no provider sets it',
      delay: 100,
      options: { app: { delayDuration: 100 }, providers: [{}, {}] },
    },
    {
      level: 'root prop over every provider',
      delay: 50,
      options: {
        app: { delayDuration: 100 },
        providers: [{ delayDuration: 300 }, { delayDuration: 200 }],
        root: { delayDuration: 50 },
      },
    },
  ])('opens after the delay of the $level', async ({ delay, options }) => {
    const user = setup();
    mountView(tree(options));
    await user.hover(trigger());
    await elapse(delay - 1);
    expect(isOpen()).toBe(false);
    await elapse(1);
    expect(isOpen()).toBe(true);
  });
});

describe('Tooltip skipDelayDuration levels (read by the provider that makes the group)', () => {
  /** Two tooltips in one group: the first opens and closes, the second is hovered `wait` ms after. */
  function pair(options: { app?: Props; providers: readonly Props[] }): Tree {
    const second = (): VNode[] => [
      h(TooltipRoot, null, () => [
        h(TooltipTrigger, { 'aria-label': 'Second' }, () => 'Second'),
        h(TooltipContent, null, () => 'Second tip'),
      ]),
    ];
    const first = tooltipView({});
    const both = (): VNode[] => [...first(), ...second()];
    const nested = options.providers.reduceRight<() => VNode[]>(
      (content, props) => () => [h(TooltipProvider, props, content)],
      both,
    );
    const { app } = options;
    return app
      ? () => [
          providing(() => {
            provideConfig({ tooltip: app });
          }, nested),
        ]
      : nested;
  }

  it.each([
    { level: 'default', wait: 250, skipped: true, options: { providers: [{ delayDuration: 100 }] } },
    { level: 'default, after it', wait: 350, skipped: false, options: { providers: [{ delayDuration: 100 }] } },
    {
      level: 'app-wide',
      wait: 900,
      skipped: true,
      options: { app: { skipDelayDuration: 1000 }, providers: [{ delayDuration: 100 }] },
    },
    {
      level: 'provider over app-wide',
      wait: 50,
      skipped: false,
      options: { app: { skipDelayDuration: 1000 }, providers: [{ delayDuration: 100, skipDelayDuration: 0 }] },
    },
    {
      level: 'outer provider when the nearest sets none',
      wait: 900,
      skipped: true,
      options: { providers: [{ delayDuration: 100, skipDelayDuration: 1000 }, {}] },
    },
    {
      level: 'nearest provider over the outer one',
      wait: 250,
      skipped: false,
      options: { providers: [{ delayDuration: 100, skipDelayDuration: 1000 }, { skipDelayDuration: 200 }] },
    },
  ])('opens $wait ms after the last close at once: $skipped ($level)', async ({ wait, skipped, options }) => {
    const user = setup();
    mountView(pair(options));
    await user.hover(trigger());
    await elapse(100);
    expect(isOpen()).toBe(true);
    await user.unhover(trigger());
    await elapse(100);
    expect(isOpen()).toBe(false);
    await elapse(wait);
    await user.hover(screen.getByRole('button', { name: 'Second' }));
    await elapse(0);
    expect(isOpen()).toBe(skipped);
  });
});

describe('Tooltip disableHoverableContent levels', () => {
  it.each([
    { level: 'default', stays: true, options: {} },
    { level: 'app-wide', stays: false, options: { app: { disableHoverableContent: true } } },
    {
      level: 'provider over app-wide',
      stays: true,
      options: { app: { disableHoverableContent: true }, providers: [{ disableHoverableContent: false }] },
    },
    {
      level: 'root prop over provider',
      stays: false,
      options: { providers: [{ disableHoverableContent: false }], root: { disableHoverableContent: true } },
    },
  ])('keeps the tooltip open on the content: $stays ($level)', async ({ stays, options }) => {
    const user = setup();
    mountView(tree(options));
    await user.hover(trigger());
    await elapse(700);
    expect(isOpen()).toBe(true);
    await user.unhover(trigger());
    await elapse(0);
    if (isOpen()) await user.hover(shownContent());
    await elapse(2000);
    expect(isOpen()).toBe(stays);
  });
});

describe('Tooltip side and align levels (Content prop, app-wide, default; no provider level)', () => {
  it.each([
    { key: 'side', level: 'default', expected: 'top', options: {} },
    { key: 'side', level: 'app-wide', expected: 'bottom', options: { app: { side: 'bottom' } } },
    {
      key: 'side',
      level: 'Content prop',
      expected: 'left',
      options: { app: { side: 'bottom' }, content: { side: 'left' } },
    },
    { key: 'align', level: 'default', expected: 'center', options: {} },
    { key: 'align', level: 'app-wide', expected: 'end', options: { app: { align: 'end' } } },
    {
      key: 'align',
      level: 'Content prop',
      expected: 'start',
      options: { app: { align: 'end' }, content: { align: 'start' } },
    },
  ])('reads $expected for $key at the $level level', async ({ key, expected, options }) => {
    stubLayout(() => document.querySelector('.cck-tooltip__trigger'));
    mountView(tree({ ...options, root: { open: true } }));
    await elapse(0);
    expect(shownContent().getAttribute(`data-${key}`)).toBe(expected);
  });
});
