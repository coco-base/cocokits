// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { defineComponent, h, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { mountView } from '../../internal/tests/mount-helpers';
import { provideSliderConfig, type SliderConfig } from '../index';
import { inputs, pair } from './fixtures';

afterEach(cleanup);

interface Levels {
  readonly app?: SliderConfig;
  readonly outer?: SliderConfig;
  readonly nearest?: SliderConfig;
  readonly instance?: SliderConfig['labels'];
  readonly locale?: string;
}

/** A component that calls `use` in `setup`, then renders the content. */
function providing(use: () => void, content: () => VNode): VNode {
  return h(
    defineComponent({
      setup() {
        use();
        return content;
      },
    }),
  );
}

function tree(levels: Levels): VNode {
  const leaf = (): VNode => pair({ defaultValue: [1234, 5678], max: 10000, labels: levels.instance });
  return providing(
    () => {
      provideConfig({ slider: levels.app, locale: levels.locale });
    },
    () =>
      providing(
        () => {
          provideSliderConfig(levels.outer ?? {});
        },
        () =>
          providing(() => {
            provideSliderConfig(levels.nearest ?? {});
          }, leaf),
      ),
  );
}

const names = (): (string | null)[] => inputs().map((input) => input.getAttribute('aria-label'));
const text = (): string | null | undefined => document.querySelector('output')?.textContent;

describe('Slider labels, per key, from each level', () => {
  it('uses the built-in texts without a provider', () => {
    mountView(() => tree({}));
    expect(names()).toEqual(['Minimum', 'Maximum']);
    expect(text()).toBe('1,234 – 5,678');
  });

  it('takes the app-wide key', () => {
    mountView(() => tree({ app: { labels: { minimum: 'App from' } } }));
    expect(names()).toEqual(['App from', 'Maximum']);
  });

  it('lets the nearest provider win over the outer one, the outer over the app, and a key left out come from above', () => {
    mountView(() =>
      tree({
        app: { labels: { minimum: 'App min', maximum: 'App max' } },
        outer: { labels: { minimum: 'Outer min', maximum: 'Outer max' } },
        nearest: { labels: { minimum: 'Near min' } },
      }),
    );
    expect(names()).toEqual(['Near min', 'Outer max']);
  });

  it('lets the instance win over every provider, and takes a range function from a level', () => {
    mountView(() =>
      tree({
        nearest: { labels: { minimum: 'Near min', range: (start, end) => `${start} to ${end}` } },
        instance: { minimum: 'Mine' },
      }),
    );
    expect(names()).toEqual(['Mine', 'Maximum']);
    expect(text()).toBe('1,234 to 5,678');
  });

  it('formats in the locale of the app-wide config', () => {
    mountView(() => tree({ locale: 'de-DE' }));
    expect(text()).toBe('1.234 – 5.678');
  });
});
