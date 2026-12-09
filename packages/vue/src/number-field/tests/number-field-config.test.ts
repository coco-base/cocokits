// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { withLevels } from '../../internal/tests/config-levels';
import { provideNumberFieldConfig, type NumberFieldConfig } from '../index';
import { decrement, increment, numberField } from './fixtures';

afterEach(cleanup);

const names = (): string[] => [
  increment()?.getAttribute('aria-label') ?? '',
  decrement()?.getAttribute('aria-label') ?? '',
];

describe('NumberField config', () => {
  it('reads labels in the order instance, provider, app-wide, default, merged per key', () => {
    mountView(() => numberField());
    expect(names()).toEqual(['Increase', 'Decrease']);
    cleanup();
    const app: NumberFieldConfig = { labels: { increment: 'App up', decrement: 'App down' } };
    const provider: NumberFieldConfig = { labels: { increment: 'Provider up' } };
    mountView(
      withLevels<NumberFieldConfig>({
        componentKey: 'numberField',
        provide: provideNumberFieldConfig,
        app,
        content: () => numberField(),
      }),
    );
    expect(names()).toEqual(['App up', 'App down']);
    cleanup();
    mountView(
      withLevels<NumberFieldConfig>({
        componentKey: 'numberField',
        provide: provideNumberFieldConfig,
        app,
        provider,
        content: () => numberField(),
      }),
    );
    expect(names()).toEqual(['Provider up', 'App down']);
    cleanup();
    mountView(
      withLevels<NumberFieldConfig>({
        componentKey: 'numberField',
        provide: provideNumberFieldConfig,
        app,
        provider,
        content: () => numberField({ labels: { decrement: 'Instance down' } }),
      }),
    );
    expect(names()).toEqual(['Provider up', 'Instance down']);
  });
});
