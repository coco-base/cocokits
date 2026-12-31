// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVELS, setAt, withLevels, type KeyCase } from '../../internal/tests/config-levels';
import { provideAutocompleteConfig, type AutocompleteConfig } from '../index';
import { active, autocompleteRoot, input, mountView, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const pick = (key: string, value: unknown): AutocompleteConfig | undefined =>
  value === undefined ? undefined : { [key]: value };

/** An Autocomplete with the config of the levels; the instance level is a prop of the root. */
function tree<V>(key: string, values: KeyCase<V>['values'], level: (typeof LEVELS)[number]) {
  const set = setAt(level, values);
  return withLevels<AutocompleteConfig>({
    componentKey: 'autocomplete',
    provide: provideAutocompleteConfig,
    app: pick(key, set.app),
    provider: pick(key, set.provider),
    content: () => [
      autocompleteRoot({ name: 'fruit', defaultValue: 'Cherry', ...pick(key, set.instance) }, { clear: true }),
    ],
  });
}

describe('Autocomplete config: requireSelection', () => {
  const values = { app: true, provider: false, instance: true };
  // After typing and Escape the text stays. It is the value with `requireSelection` off, and no value with it on.
  const expected = { default: 'Cherryxy', 'app-wide': '', 'per-component': 'Cherryxy', instance: '' };

  it.each(LEVELS)('reads the value of the %s level', async (level) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(tree('requireSelection', values, level));
    await user.click(input());
    await user.keyboard('xy');
    await user.keyboard('{Escape}');
    expect(input().value).toBe('Cherryxy');
    expect(document.querySelector<HTMLInputElement>('input[name="fruit"]')?.value ?? '').toBe(expected[level]);
  });
});

describe('Autocomplete config: autoHighlight', () => {
  const values = { app: true, provider: false, instance: true };
  const expected = { default: '', 'app-wide': 'Apple', 'per-component': '', instance: 'Apple' };

  it.each(LEVELS)('reads the value of the %s level', async (level) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(tree('autoHighlight', values, level));
    await user.click(input());
    await screen.findByRole('listbox');
    expect(active()).toBe(expected[level]);
  });
});

describe('Autocomplete config: labels', () => {
  const values = { app: { clear: 'App' }, provider: { clear: 'Near' }, instance: { clear: 'Mine' } };
  const expected = { default: 'Clear', 'app-wide': 'App', 'per-component': 'Near', instance: 'Mine' };

  it.each(LEVELS)('reads the clear label of the %s level', (level) => {
    mountView(tree('labels', values, level));
    expect(document.querySelector('.cck-autocomplete__clear')?.getAttribute('aria-label')).toBe(expected[level]);
  });
});

describe('Autocomplete config: optionConfig', () => {
  const disabled = () => ({ disabled: true });
  const enabled = () => ({});
  const values = { app: disabled, provider: enabled, instance: disabled };
  const expected = { default: false, 'app-wide': true, 'per-component': false, instance: true };

  it.each(LEVELS)('reads the function of the %s level', async (level) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(tree('optionConfig', values, level));
    await user.click(input());
    expect((await screen.findByRole('option', { name: 'Apple' })).hasAttribute('aria-disabled')).toBe(expected[level]);
  });

  it('gives optionConfig the value and the label of the option, and lets an own disabled win', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const optionConfig = vi.fn(({ value }: { value: string }) => ({ disabled: value === 'Cherry' }));
    mountView(() => [autocompleteRoot({ optionConfig })]);
    await user.click(input());
    expect((await screen.findByRole('option', { name: 'Cherry' })).hasAttribute('aria-disabled')).toBe(true);
    expect(optionConfig).toHaveBeenCalledWith({ value: 'Cherry', label: 'Cherry' });
  });
});
