// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Tooltip, type TooltipConfig } from '../index';
import { elapse, isOpen, setup, stubTopLayer, tooltipContent } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'Date'] });
  Reflect.set(globalThis, 'jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Reflect.deleteProperty(globalThis, 'jest');
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/**
 * The levels the tooltip reads a key from, from the outside in. `nearest` and `outer` are `Tooltip.Provider` props;
 * `root` is the props of `Tooltip.Root`; `content` the props of `Tooltip.Content`.
 */
interface Levels {
  readonly app?: TooltipConfig;
  readonly outer?: Pick<TooltipConfig, 'delayDuration' | 'skipDelayDuration' | 'disableHoverableContent'>;
  readonly nearest?: Pick<TooltipConfig, 'delayDuration' | 'skipDelayDuration' | 'disableHoverableContent'>;
  readonly root?: Pick<TooltipConfig, 'delayDuration' | 'disableHoverableContent'>;
  readonly content?: Pick<TooltipConfig, 'side' | 'align'>;
}

/** Two tooltips, so the delay group shows. */
function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <StrictMode>
      <ConfigProvider tooltip={levels.app}>
        <Tooltip.Provider {...levels.outer}>
          <Tooltip.Provider {...levels.nearest}>
            <Tooltip.Root {...levels.root}>
              <Tooltip.Trigger>One</Tooltip.Trigger>
              <Tooltip.Content {...levels.content}>First tip</Tooltip.Content>
            </Tooltip.Root>
            <Tooltip.Root>
              <Tooltip.Trigger>Two</Tooltip.Trigger>
              <Tooltip.Content>Second tip</Tooltip.Content>
            </Tooltip.Root>
          </Tooltip.Provider>
        </Tooltip.Provider>
      </ConfigProvider>
    </StrictMode>
  );
}

const button = (name: string): HTMLElement => {
  const found = [...document.querySelectorAll('button')].find((candidate) => candidate.textContent === name);
  if (!found) throw new Error(`no button ${name}`);
  return found;
};

/** Whether the first tooltip shows `after` milliseconds after the pointer entered its trigger. */
async function shownAfter(levels: Levels, after: number): Promise<boolean> {
  const user = setup();
  render(<Tree levels={levels} />);
  await user.hover(button('One'));
  elapse(after);
  const shown = isOpen();
  cleanup();
  document.body.innerHTML = '';
  return shown;
}

describe('Tooltip delayDuration, read by the Root, from each level', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly delay: number }[] = [
    { name: 'the built-in default', levels: {}, delay: 700 },
    { name: 'the app-wide key', levels: { app: { delayDuration: 1000 } }, delay: 1000 },
    {
      name: 'a Provider over the app-wide key',
      levels: { app: { delayDuration: 1000 }, nearest: { delayDuration: 2000 } },
      delay: 2000,
    },
    {
      name: 'the nearest Provider over the outer one',
      levels: { outer: { delayDuration: 2000 }, nearest: { delayDuration: 3000 } },
      delay: 3000,
    },
    {
      name: 'the outer Provider when the nearest sets none',
      levels: { app: { delayDuration: 1000 }, outer: { delayDuration: 2000 }, nearest: {} },
      delay: 2000,
    },
    {
      name: 'the app-wide key when no Provider sets one',
      levels: { app: { delayDuration: 1000 }, outer: {}, nearest: {} },
      delay: 1000,
    },
    {
      name: 'the prop of the Root over every Provider',
      levels: { app: { delayDuration: 1000 }, nearest: { delayDuration: 3000 }, root: { delayDuration: 4000 } },
      delay: 4000,
    },
  ];
  for (const row of rows) {
    it(`reads ${row.name}: ${String(row.delay)} ms`, async () => {
      expect(await shownAfter(row.levels, row.delay - 1)).toBe(false);
      expect(await shownAfter(row.levels, row.delay)).toBe(true);
    });
  }
});

describe('Tooltip disableHoverableContent, read by the Root, from each level', () => {
  /** Whether the tooltip is still shown 50 ms after the pointer left the trigger for the content. */
  async function hoverableWith(levels: Levels): Promise<boolean> {
    const user = setup();
    render(<Tree levels={{ ...levels, root: { delayDuration: 0, ...levels.root } }} />);
    await user.hover(button('One'));
    elapse(1);
    await waitFor(() => {
      expect(isOpen()).toBe(true);
    });
    const content = tooltipContent();
    if (!content) throw new Error('no tooltip content');
    await user.unhover(button('One'));
    await user.hover(content);
    elapse(50);
    const kept = isOpen();
    cleanup();
    document.body.innerHTML = '';
    return kept;
  }

  const rows: readonly { readonly name: string; readonly levels: Levels; readonly kept: boolean }[] = [
    { name: 'the built-in default (false)', levels: {}, kept: true },
    { name: 'the app-wide key', levels: { app: { disableHoverableContent: true } }, kept: false },
    {
      name: 'a Provider over the app-wide key',
      levels: { app: { disableHoverableContent: true }, nearest: { disableHoverableContent: false } },
      kept: true,
    },
    {
      name: 'the outer Provider when the nearest sets none',
      levels: { outer: { disableHoverableContent: true }, nearest: {} },
      kept: false,
    },
    {
      name: 'the prop of the Root over a Provider',
      levels: { nearest: { disableHoverableContent: true }, root: { disableHoverableContent: false } },
      kept: true,
    },
  ];
  for (const row of rows) {
    it(`reads ${row.name}: the content ${row.kept ? 'stays' : 'closes'} under the pointer`, async () => {
      expect(await hoverableWith(row.levels)).toBe(row.kept);
    });
  }
});

describe('Tooltip skipDelayDuration, read by the Provider, from each level', () => {
  /** Whether the second tooltip shows at once, `after` milliseconds after the first one hid (100 ms after the pointer left). */
  async function skipsAfter(levels: Levels, after: number): Promise<boolean> {
    const user = setup();
    render(<Tree levels={{ ...levels, nearest: { delayDuration: 100, ...levels.nearest } }} />);
    await user.hover(button('One'));
    elapse(100);
    await waitFor(() => {
      expect(isOpen()).toBe(true);
    });
    await user.unhover(button('One'));
    elapse(100);
    await waitFor(() => {
      expect(isOpen()).toBe(false);
    });
    elapse(after);
    await user.hover(button('Two'));
    const shown = tooltipContent()?.textContent === 'Second tip';
    cleanup();
    document.body.innerHTML = '';
    return shown;
  }

  const rows: readonly { readonly name: string; readonly levels: Levels; readonly window: number }[] = [
    { name: 'the built-in default', levels: {}, window: 300 },
    { name: 'the app-wide key', levels: { app: { skipDelayDuration: 1000 } }, window: 1000 },
    {
      name: 'a Provider over the app-wide key',
      levels: { app: { skipDelayDuration: 1000 }, nearest: { skipDelayDuration: 2000 } },
      window: 2000,
    },
    {
      name: 'the outer Provider when the nearest sets none',
      levels: { outer: { skipDelayDuration: 2000 }, nearest: {} },
      window: 2000,
    },
  ];
  for (const row of rows) {
    it(`reads ${row.name}: the next hover skips the delay for ${String(row.window)} ms`, async () => {
      expect(await skipsAfter(row.levels, row.window - 100)).toBe(true);
      expect(await skipsAfter(row.levels, row.window + 100)).toBe(false);
    });
  }
});

describe('Tooltip side and align, read by the Content: the prop, the app-wide key, the built-in value', () => {
  const keys = [
    { key: 'side', attribute: 'data-side', builtIn: 'top', x: 'bottom', y: 'right' },
    { key: 'align', attribute: 'data-align', builtIn: 'center', x: 'start', y: 'end' },
  ] as const;
  for (const { key, attribute, builtIn, x, y } of keys) {
    const rows: readonly { readonly name: string; readonly levels: Levels; readonly sees: string }[] = [
      { name: 'the built-in value', levels: {}, sees: builtIn },
      { name: 'the app-wide key', levels: { app: { [key]: x } }, sees: x },
      {
        name: 'the prop of the Content over the app-wide key',
        levels: { app: { [key]: x }, content: { [key]: y } },
        sees: y,
      },
    ];
    for (const row of rows) {
      it(`reads ${key} from ${row.name}: ${attribute} is ${row.sees}`, async () => {
        render(<Tree levels={{ ...row.levels, root: { delayDuration: 0 } }} />);
        const user = setup();
        await user.hover(button('One'));
        elapse(1);
        await waitFor(() => {
          expect(tooltipContent()?.getAttribute(attribute)).toBe(row.sees);
        });
      });
    }
  }

  it('has no Provider level for side and align: a Provider takes no such prop', () => {
    const compileOnly = (): ReactElement => (
      // @ts-expect-error `Tooltip.Provider` has no `side` prop (the keys it has are the three of the reference).
      <Tooltip.Provider side="bottom" />
    );
    expect(typeof compileOnly).toBe('function');
  });
});
