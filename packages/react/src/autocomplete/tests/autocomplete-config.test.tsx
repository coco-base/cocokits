// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { AutocompleteConfigProvider, type AutocompleteConfig } from '../index';
import { active, Example, input, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The levels an Autocomplete reads a key from, from the outside in; a missing level sets nothing. */
interface Levels {
  readonly app?: AutocompleteConfig;
  readonly outer?: AutocompleteConfig;
  readonly nearest?: AutocompleteConfig;
  readonly instance?: AutocompleteConfig;
}

function Tree({ levels, children }: { readonly levels: Levels; readonly children?: ReactNode }): ReactElement {
  return (
    <ConfigProvider autocomplete={levels.app}>
      <AutocompleteConfigProvider {...levels.outer}>
        <AutocompleteConfigProvider {...levels.nearest}>
          <Example clear name="fruit" defaultValue="Cherry" {...levels.instance} />
          {children}
        </AutocompleteConfigProvider>
      </AutocompleteConfigProvider>
    </ConfigProvider>
  );
}

describe('Autocomplete config: requireSelection', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly kept: boolean }[] = [
    { name: 'the built-in default (false)', levels: {}, kept: true },
    { name: 'the app-wide key', levels: { app: { requireSelection: true } }, kept: false },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { requireSelection: true }, nearest: { requireSelection: false } },
      kept: true,
    },
    {
      name: 'the nearest provider over an outer one',
      levels: { outer: { requireSelection: false }, nearest: { requireSelection: true } },
      kept: false,
    },
    {
      name: 'an outer provider that the nearest leaves out',
      levels: { outer: { requireSelection: true }, nearest: {} },
      kept: false,
    },
    {
      name: 'the instance over every level',
      levels: {
        app: { requireSelection: false },
        nearest: { requireSelection: false },
        instance: { requireSelection: true },
      },
      kept: false,
    },
  ];

  it.each(rows)('reads $name', async ({ levels, kept }) => {
    const user = userEvent.setup();
    render(<Tree levels={levels} />);
    await user.click(input());
    await user.keyboard('xy');
    await user.keyboard('{Escape}');
    // The text stays. With the selection required, it is no value.
    expect(input().value).toBe('Cherryxy');
    expect(document.querySelector<HTMLInputElement>('input[name="fruit"]')?.value ?? '').toBe(kept ? 'Cherryxy' : '');
  });
});

describe('Autocomplete config: autoHighlight', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly highlighted: boolean }[] = [
    { name: 'the built-in default (false)', levels: {}, highlighted: false },
    { name: 'the app-wide key', levels: { app: { autoHighlight: true } }, highlighted: true },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { autoHighlight: true }, nearest: { autoHighlight: false } },
      highlighted: false,
    },
    {
      name: 'the instance over a provider',
      levels: { nearest: { autoHighlight: false }, instance: { autoHighlight: true } },
      highlighted: true,
    },
  ];

  it.each(rows)('reads $name', async ({ levels, highlighted }) => {
    const user = userEvent.setup();
    render(<Tree levels={levels} />);
    await user.click(input());
    await screen.findByRole('listbox');
    expect(active()).toBe(highlighted ? 'Apple' : '');
  });
});

describe('Autocomplete config: labels and optionConfig', () => {
  const clearName = (): string | null =>
    document.querySelector('.cck-autocomplete__clear')?.getAttribute('aria-label') ?? null;

  it.each([
    { name: 'the built-in default', levels: {}, text: 'Clear' },
    { name: 'the app-wide key', levels: { app: { labels: { clear: 'App' } } }, text: 'App' },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { labels: { clear: 'App' } }, nearest: { labels: { clear: 'Near' } } },
      text: 'Near',
    },
    {
      name: 'the instance over every level',
      levels: { nearest: { labels: { clear: 'Near' } }, instance: { labels: { clear: 'Mine' } } },
      text: 'Mine',
    },
  ] satisfies readonly { name: string; levels: Levels; text: string }[])(
    'reads the clear label from $name',
    ({ levels, text }) => {
      render(<Tree levels={levels} />);
      expect(clearName()).toBe(text);
    },
  );

  it.each([
    { name: 'the app-wide key', levels: { app: { optionConfig: () => ({ disabled: true }) } }, disabled: true },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { optionConfig: () => ({ disabled: true }) }, nearest: { optionConfig: () => ({}) } },
      disabled: false,
    },
    {
      name: 'the instance over a provider',
      levels: { nearest: { optionConfig: () => ({}) }, instance: { optionConfig: () => ({ disabled: true }) } },
      disabled: true,
    },
  ] satisfies readonly { name: string; levels: Levels; disabled: boolean }[])(
    'reads optionConfig from $name',
    async ({ levels, disabled }) => {
      const user = userEvent.setup();
      render(<Tree levels={levels} />);
      await user.click(input());
      const apple = await screen.findByRole('option', { name: 'Apple' });
      expect(apple.hasAttribute('aria-disabled')).toBe(disabled);
    },
  );

  it('gives optionConfig the value and the label of the option, and lets an own disabled win', async () => {
    const user = userEvent.setup();
    const optionConfig = vi.fn(({ value }: { value: string }) => ({ disabled: value === 'Cherry' }));
    render(<Example optionConfig={optionConfig} />);
    await user.click(input());
    expect((await screen.findByRole('option', { name: 'Cherry' })).hasAttribute('aria-disabled')).toBe(true);
    expect(optionConfig).toHaveBeenCalledWith({ value: 'Cherry', label: 'Cherry' });
  });
});
