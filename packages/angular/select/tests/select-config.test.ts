import { provideCckConfig } from '@cocokits/angular-core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { selectAnatomy } from '@cocokits/machines/select';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CCK_SELECT_CONFIG, CckSelectImports, provideCckSelectConfig, type CckSelectConfig } from '../index';
import { activeName, nextTask, trigger } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

const imports = [...CckSelectImports];
const { classes } = selectAnatomy;

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

const provider = (config: CckSelectConfig): unknown => provideCckSelectConfig(config);
const appWide = (config: CckSelectConfig): unknown => provideCckConfig({ select: config });

describe('Select typeaheadDebounceInterval by level', () => {
  const options = `<cck-select-option value="n1">New York</cck-select-option>
    <cck-select-option value="a">apple</cck-select-option>`;

  /** After a pause of 80 ms the buffer is empty only when the interval is shorter; then `a` finds "apple". */
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly attribute?: string;
    readonly resets: boolean;
  }[] = [
    { name: 'built-in 500 keeps the text', providers: [], resets: false },
    { name: 'app-wide key', providers: [appWide({ typeaheadDebounceInterval: 30 })], resets: true },
    {
      name: 'provider over app-wide',
      providers: [appWide({ typeaheadDebounceInterval: 30 }), provider({ typeaheadDebounceInterval: 1000 })],
      resets: false,
    },
    {
      name: 'raw token value is the whole level',
      providers: [{ provide: CCK_SELECT_CONFIG, useValue: { typeaheadDebounceInterval: 30 } }],
      resets: true,
    },
    {
      name: 'instance input over the provider',
      providers: [provider({ typeaheadDebounceInterval: 1000 })],
      attribute: '[typeaheadDebounceInterval]="30"',
      resets: true,
    },
  ];

  it.each(rows)('$name', async ({ providers, attribute = '', resets }) => {
    const user = userEvent.setup();
    await render(`<cck-select aria-label="Dish" ${attribute}>${options}</cck-select>`, {
      imports,
      providers: providers as never[],
    });
    await user.tab();
    await user.keyboard('n');
    await screen.findByRole('listbox');
    expect(activeName()).toBe('New York');
    await nextTask(80);
    await user.keyboard('a');
    expect(activeName()).toBe(resets ? 'apple' : 'New York');
  });
});

describe('Select canSelectNullableOptions by level', () => {
  const template = (attribute: string): string => `<cck-select aria-label="Dish" placeholder="Choose" ${attribute}
    [value]="value">
      <cck-select-option [value]="null">Nothing</cck-select-option>
      <cck-select-option value="cake">Cake</cck-select-option>
    </cck-select>`;
  const shown = (): string => trigger().querySelector(`.${classes.value}`)?.textContent.trim() ?? '';

  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly attribute?: string;
    readonly selected: boolean;
  }[] = [
    { name: 'built-in false', providers: [], selected: false },
    { name: 'app-wide key', providers: [appWide({ canSelectNullableOptions: true })], selected: true },
    { name: 'provider', providers: [provider({ canSelectNullableOptions: true })], selected: true },
    {
      name: 'provider over app-wide',
      providers: [appWide({ canSelectNullableOptions: true }), provider({ canSelectNullableOptions: false })],
      selected: false,
    },
    {
      name: 'instance over the provider',
      providers: [provider({ canSelectNullableOptions: true })],
      attribute: '[canSelectNullableOptions]="false"',
      selected: false,
    },
  ];

  it.each(rows)('$name', async ({ providers, attribute = '', selected }) => {
    await render(template(attribute), {
      imports,
      providers: providers as never[],
      componentProperties: { value: null },
    });
    expect(shown()).toBe(selected ? 'Nothing' : '');
  });
});
