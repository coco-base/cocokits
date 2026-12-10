// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { providing } from '../../internal/tests/config-levels';
import { provideProgressConfig, type ProgressConfig } from '../index';
import { example, mountView, partOf } from './fixtures';

afterEach(cleanup);

interface Levels {
  readonly app?: ProgressConfig;
  readonly locale?: string;
  readonly outer?: ProgressConfig;
  readonly nearest?: ProgressConfig;
  readonly instance?: Intl.NumberFormatOptions;
  readonly instanceLocale?: string;
}

const ONE_DECIMAL: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 1 };
const TWO_DECIMALS: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 2 };
const MEGABYTE: Intl.NumberFormatOptions = { style: 'unit', unit: 'megabyte' };

const text = (levels: Levels): string => {
  const own = {
    value: 42.567,
    ...(levels.instance === undefined ? {} : { format: levels.instance }),
    ...(levels.instanceLocale === undefined ? {} : { locale: levels.instanceLocale }),
  };
  const { container } = mountView(() =>
    providing(
      () => {
        provideConfig({
          ...(levels.locale === undefined ? {} : { locale: levels.locale }),
          ...(levels.app === undefined ? {} : { progress: levels.app }),
        });
      },
      () =>
        providing(
          () => {
            if (levels.outer) provideProgressConfig(levels.outer);
          },
          () =>
            providing(
              () => {
                if (levels.nearest) provideProgressConfig(levels.nearest);
              },
              () => h('div', [example(own)]),
            ),
        ),
    ),
  );
  const value = partOf(container, 'value').textContent;
  cleanup();
  return value;
};

describe('Progress format, from each level', () => {
  it('reads the instance, then the nearest provider, the outer one, the app-wide key and the default', () => {
    expect(text({})).toBe('43%');
    expect(text({ app: { format: ONE_DECIMAL } })).toBe('42.6%');
    expect(text({ app: { format: ONE_DECIMAL }, outer: { format: TWO_DECIMALS } })).toBe('42.57%');
    expect(text({ outer: { format: TWO_DECIMALS }, nearest: { format: ONE_DECIMAL } })).toBe('42.6%');
    expect(text({ nearest: { format: ONE_DECIMAL }, instance: MEGABYTE })).toBe('42.567 MB');
  });
});

describe('Progress locale, from each level', () => {
  it('reads the instance, then the app-wide locale, then en-US', () => {
    const format = { app: { format: ONE_DECIMAL } };
    expect(text(format)).toBe('42.6%');
    expect(text({ ...format, locale: 'de-DE' })).toBe('42,6\u00a0%');
    expect(text({ ...format, locale: 'de-DE', instanceLocale: 'en-US' })).toBe('42.6%');
  });
});
