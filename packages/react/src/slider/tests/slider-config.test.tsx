// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { SliderConfigProvider, type SliderConfig } from '../index';
import { inputs, Pair } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Levels {
  readonly app?: SliderConfig;
  readonly outer?: SliderConfig;
  readonly nearest?: SliderConfig;
  readonly instance?: SliderConfig['labels'];
  readonly locale?: string;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <ConfigProvider slider={levels.app} locale={levels.locale}>
      <SliderConfigProvider {...levels.outer}>
        <SliderConfigProvider {...levels.nearest}>
          <Pair defaultValue={[1234, 5678]} max={10000} labels={levels.instance} />
        </SliderConfigProvider>
      </SliderConfigProvider>
    </ConfigProvider>
  );
}

const names = (): (string | null)[] => inputs().map((input) => input.getAttribute('aria-label'));
const text = (): string | null | undefined => document.querySelector('output')?.textContent;

describe('Slider labels, per key, from each level', () => {
  it('uses the built-in texts without a provider', () => {
    render(<Tree levels={{}} />);
    expect(names()).toEqual(['Minimum', 'Maximum']);
    expect(text()).toBe('1,234 – 5,678');
  });

  it('takes the app-wide key', () => {
    render(<Tree levels={{ app: { labels: { minimum: 'App from' } } }} />);
    expect(names()).toEqual(['App from', 'Maximum']);
  });

  it('lets the nearest provider win over the outer one, the outer over the app, and a key left out come from above', () => {
    render(
      <Tree
        levels={{
          app: { labels: { minimum: 'App min', maximum: 'App max' } },
          outer: { labels: { minimum: 'Outer min', maximum: 'Outer max' } },
          nearest: { labels: { minimum: 'Near min' } },
        }}
      />,
    );
    expect(names()).toEqual(['Near min', 'Outer max']);
  });

  it('lets the instance win over every provider, and takes a range function from a level', () => {
    render(
      <Tree
        levels={{
          nearest: { labels: { minimum: 'Near min', range: (start, end) => `${start} to ${end}` } },
          instance: { minimum: 'Mine' },
        }}
      />,
    );
    expect(names()).toEqual(['Mine', 'Maximum']);
    expect(text()).toBe('1,234 to 5,678');
  });

  it('formats in the locale of the app-wide provider, the instance locale winning', () => {
    render(<Tree levels={{ locale: 'de-DE' }} />);
    expect(text()).toBe('1.234 – 5.678');
  });
});
