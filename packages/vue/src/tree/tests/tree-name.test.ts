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

/** The name check waits one frame after mount. */
const nextFrame = (): Promise<unknown> => new Promise((resolve) => requestAnimationFrame(resolve));

describe('Tree name', () => {
  it('warns once when the tree has no name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(treeFixture({ root: {} }).Host);
    await nextFrame();
    expect(nameWarnings(warn)).toEqual([
      [
        'CocoKits: a Tree has no accessible name. Add an aria-label, or an aria-labelledby that points to an element with text.',
      ],
    ]);
  });

  it.each([['aria-label'], ['aria-labelledby']])('never warns with %s', async (name) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const heading = document.body.appendChild(document.createElement('h2'));
    heading.id = 'tree-name';
    heading.textContent = 'Files';
    render(treeFixture({ root: { [name]: heading.id } }).Host);
    await nextFrame();
    expect(nameWarnings(warn)).toHaveLength(0);
    heading.remove();
  });
});
