// @vitest-environment jsdom
import { createSSRApp, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/vue';
import { full, stubOverlayBrowser, type RootProps } from './fixtures';

let mounted: App | undefined;
beforeEach(stubOverlayBrowser);
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const makeApp = (props: RootProps): App => createSSRApp({ render: () => full(props) });

const cases: readonly (readonly [string, RootProps])[] = [
  ['the default layout', { length: 237, pageSizeOptions: [10, 25, 50], defaultPageSize: 10, defaultPageIndex: 2 }],
  ['page links with edges', { length: 1000, pageSize: 10, showEdges: true, defaultPageIndex: 20 }],
  ['page links with a window of one sibling', { length: 237, pageSize: 10, siblingCount: 1, defaultPageIndex: 5 }],
  ['an empty list', { length: 0, pageSize: 10 }],
  ['a disabled paginator', { length: 100, pageSize: 10, disabled: true }],
];

describe('Paginator server render', () => {
  it('renders the final markup: roles, names, the current item and the range', async () => {
    const html = await renderToString(makeApp({ length: 237, pageSizeOptions: [10, 25], defaultPageSize: 10 }));
    expect(html).toContain('class="cck-paginator"');
    expect(html).toContain('aria-label="Pagination"');
    expect(html).toContain('role="status"');
    expect(html).toContain('1–10 of 237');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-label="Page 1"');
    expect(html).toContain('aria-label="Page 5"');
    expect(html).not.toContain('aria-label="Page 6"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });
});

describe('Paginator hydration', () => {
  it.each(cases)('hydrates %s without a mismatch', async (_name, props) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp(props));
    const serverHtml = container.innerHTML;
    mounted = makeApp(props);
    mounted.mount(container);
    expect(container.innerHTML).toBe(serverHtml);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
