// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Popover, PopoverConfigProvider, type PopoverConfig } from '../index';
import { stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The levels the Content reads a key from, from the outside in. `instance` is the props of `Popover.Content`. */
interface Levels {
  readonly app?: PopoverConfig;
  readonly outer?: PopoverConfig;
  readonly nearest?: PopoverConfig;
  readonly instance?: PopoverConfig;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <StrictMode>
      <ConfigProvider popover={levels.app}>
        <PopoverConfigProvider {...levels.outer}>
          <PopoverConfigProvider {...levels.nearest}>
            <Popover.Root defaultOpen>
              <Popover.Trigger>Share</Popover.Trigger>
              <Popover.Content aria-label="Share link" {...levels.instance}>
                <Popover.Close>Done</Popover.Close>
              </Popover.Content>
            </Popover.Root>
          </PopoverConfigProvider>
        </PopoverConfigProvider>
      </ConfigProvider>
    </StrictMode>
  );
}

const keys = [
  { key: 'side', attribute: 'data-side', builtIn: 'bottom', x: 'top', y: 'right' },
  { key: 'align', attribute: 'data-align', builtIn: 'center', x: 'start', y: 'end' },
] as const;

describe.each(keys)('Popover $key, read by the Content, from each level', ({ key, attribute, builtIn, x, y }) => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly sees: string }[] = [
    { name: 'the built-in value', levels: {}, sees: builtIn },
    { name: 'the app-wide key', levels: { app: { [key]: x } }, sees: x },
    { name: 'a provider', levels: { nearest: { [key]: x } }, sees: x },
    { name: 'a provider over the app-wide key', levels: { app: { [key]: x }, nearest: { [key]: y } }, sees: y },
    {
      name: 'the nearest provider over the outer one',
      levels: { outer: { [key]: x }, nearest: { [key]: y } },
      sees: y,
    },
    { name: 'the outer provider when the nearest sets none', levels: { outer: { [key]: x }, nearest: {} }, sees: x },
    {
      name: 'the prop of the Content over a provider',
      levels: { nearest: { [key]: y }, instance: { [key]: x } },
      sees: x,
    },
  ];
  for (const row of rows) {
    it(`reads ${row.name}: ${attribute} is ${row.sees}`, async () => {
      render(<Tree levels={row.levels} />);
      await waitFor(() => {
        expect(document.querySelector('.cck-popover__content')?.getAttribute(attribute)).toBe(row.sees);
      });
    });
  }
});
