// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { treeFixture } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const nameWarnings = (spy: { readonly mock: { readonly calls: readonly unknown[][] } }): unknown[][] =>
  spy.mock.calls.filter((call) => String(call[0]).includes('accessible name'));

describe('Tree name', () => {
  it('warns once when the tree has no name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(treeFixture({ root: {} }).Host);
    expect(nameWarnings(warn)).toHaveLength(1);
  });

  it.each([['aria-label'], ['aria-labelledby']])('never warns with %s', (name) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(treeFixture({ root: { [name]: 'x' } }).Host);
    expect(nameWarnings(warn)).toHaveLength(0);
  });
});
