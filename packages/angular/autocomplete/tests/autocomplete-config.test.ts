import { provideCckConfig } from '@cocokits/angular-core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CCK_AUTOCOMPLETE_CONFIG,
  CckAutocompleteImports,
  provideCckAutocompleteConfig,
  type CckAutocompleteConfig,
} from '../index';
import { activeName, input } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

const imports = [...CckAutocompleteImports];

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

const provider = (config: CckAutocompleteConfig): unknown => provideCckAutocompleteConfig(config);
const appWide = (config: CckAutocompleteConfig): unknown => provideCckConfig({ autocomplete: config });

interface Row {
  readonly name: string;
  readonly providers: unknown[];
  readonly attribute?: string;
  /** The value the key resolves to. */
  readonly result: boolean;
}

const options = `<cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
  <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>`;

describe('Autocomplete requireSelection by level', () => {
  const template = (attribute: string): string => `
    <input [cckAutocomplete]="auto" aria-label="Dish" name="dish" value="Cake" />
    <cck-autocomplete #auto="cckAutocomplete" ${attribute}>${options}</cck-autocomplete>
    <button>after</button>`;

  const rows: readonly Row[] = [
    { name: 'built-in false', providers: [], result: false },
    { name: 'app-wide key', providers: [appWide({ requireSelection: true })], result: true },
    { name: 'provider', providers: [provider({ requireSelection: true })], result: true },
    {
      name: 'provider over app-wide',
      providers: [appWide({ requireSelection: true }), provider({ requireSelection: false })],
      result: false,
    },
    {
      name: 'raw token value is the whole level',
      providers: [{ provide: CCK_AUTOCOMPLETE_CONFIG, useValue: { requireSelection: true } }],
      result: true,
    },
    {
      name: 'instance over the provider',
      providers: [provider({ requireSelection: false })],
      attribute: '[requireSelection]="true"',
      result: true,
    },
  ];

  it.each(rows)('$name', async ({ providers, attribute = '', result }) => {
    const user = userEvent.setup();
    await render(template(attribute), { imports, providers: providers as never[] });
    await user.type(input(), 'xyz');
    await user.keyboard('{Escape}');
    // The text stays. With the selection required, it is no value.
    expect(input().value).toBe('Cakexyz');
    expect(document.querySelector<HTMLInputElement>('input[name="dish"]')?.value ?? '').toBe(result ? '' : 'Cakexyz');
  });
});

describe('Autocomplete autoActiveFirstOption by level', () => {
  const template = (attribute: string): string => `
    <input [cckAutocomplete]="auto" aria-label="Dish" />
    <cck-autocomplete #auto="cckAutocomplete" ${attribute}>${options}</cck-autocomplete>`;

  const rows: readonly Row[] = [
    { name: 'built-in false', providers: [], result: false },
    { name: 'app-wide key', providers: [appWide({ autoActiveFirstOption: true })], result: true },
    { name: 'provider', providers: [provider({ autoActiveFirstOption: true })], result: true },
    {
      name: 'instance over the provider',
      providers: [provider({ autoActiveFirstOption: true })],
      attribute: '[autoActiveFirstOption]="false"',
      result: false,
    },
  ];

  it.each(rows)('$name', async ({ providers, attribute = '', result }) => {
    const user = userEvent.setup();
    await render(template(attribute), { imports, providers: providers as never[] });
    await user.click(input());
    await screen.findByRole('listbox');
    expect(activeName()).toBe(result ? 'Cake' : '');
  });
});

describe('Autocomplete labels.clear by level', () => {
  const template = (attribute: string): string => `
    <input [cckAutocomplete]="auto" aria-label="Dish" />
    <button [cckAutocompleteClearFor]="auto"></button>
    <cck-autocomplete #auto="cckAutocomplete" ${attribute}>${options}</cck-autocomplete>`;

  const rows: readonly { name: string; providers: unknown[]; attribute?: string; label: string }[] = [
    { name: 'built-in', providers: [], label: 'Clear' },
    { name: 'app-wide key', providers: [appWide({ labels: { clear: 'App' } })], label: 'App' },
    {
      name: 'provider over app-wide',
      providers: [appWide({ labels: { clear: 'App' } }), provider({ labels: { clear: 'Provider' } })],
      label: 'Provider',
    },
    {
      name: 'instance over the provider',
      providers: [provider({ labels: { clear: 'Provider' } })],
      attribute: '[labels]="{ clear: \'Instance\' }"',
      label: 'Instance',
    },
  ];

  it.each(rows)('$name', async ({ providers, attribute = '', label }) => {
    await render(template(attribute), { imports, providers: providers as never[] });
    expect(screen.getByRole('button', { hidden: true }).getAttribute('aria-label')).toBe(label);
  });
});

describe('Autocomplete optionConfig by level', () => {
  const template = (attribute: string): string => `
    <input [cckAutocomplete]="auto" aria-label="Dish" />
    <cck-autocomplete #auto="cckAutocomplete" ${attribute}>${options}</cck-autocomplete>`;
  const noPizza = (option: { value: string }): { disabled: boolean } => ({ disabled: option.value === 'Pizza' });
  const noCake = (option: { value: string }): { disabled: boolean } => ({ disabled: option.value === 'Cake' });

  const rows: readonly { name: string; providers: unknown[]; attribute?: string; disabled: string }[] = [
    { name: 'none', providers: [], disabled: '' },
    { name: 'app-wide key', providers: [appWide({ optionConfig: noPizza })], disabled: 'Pizza' },
    {
      name: 'provider over app-wide',
      providers: [appWide({ optionConfig: noPizza }), provider({ optionConfig: noCake })],
      disabled: 'Cake',
    },
    {
      name: 'instance over the provider',
      providers: [provider({ optionConfig: noCake })],
      attribute: '[optionConfig]="noPizza"',
      disabled: 'Pizza',
    },
  ];

  it.each(rows)('$name', async ({ providers, attribute = '', disabled }) => {
    const user = userEvent.setup();
    await render(template(attribute), {
      imports,
      providers: providers as never[],
      componentProperties: { noPizza },
    });
    await user.click(input());
    await screen.findByRole('listbox');
    const names = screen
      .getAllByRole('option')
      .filter((option) => option.getAttribute('aria-disabled') === 'true')
      .map((option) => option.textContent.trim());
    expect(names.join()).toBe(disabled);
  });
});
