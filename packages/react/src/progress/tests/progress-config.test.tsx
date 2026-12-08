// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { ProgressConfigProvider, type ProgressConfig } from '../index';
import { Example } from './fixtures';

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

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <ConfigProvider progress={levels.app} {...(levels.locale === undefined ? {} : { locale: levels.locale })}>
      <ProgressConfigProvider {...levels.outer}>
        <ProgressConfigProvider {...levels.nearest}>
          <Example
            value={42.567}
            {...(levels.instance === undefined ? {} : { format: levels.instance })}
            {...(levels.instanceLocale === undefined ? {} : { locale: levels.instanceLocale })}
          />
        </ProgressConfigProvider>
      </ProgressConfigProvider>
    </ConfigProvider>
  );
}

const text = (levels: Levels): string | null => {
  const { container } = render(<Tree levels={levels} />);
  const value = container.querySelector('.cck-progress__value')?.textContent ?? null;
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
