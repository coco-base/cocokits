// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { provideConfig } from '@cocokits/vue-core';
import { providePaginatorConfig, type PaginatorConfig } from '../index';
import { full, mountView, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const itemCount = (): number => document.querySelectorAll('.cck-paginator__list > *').length;
const status = (): string => screen.getByRole('status').textContent;

/** A component that calls `use` in `setup`, then renders the content. */
const providing = (use: () => void, content: () => ReturnType<typeof h>): ReturnType<typeof h> =>
  h(
    defineComponent({
      setup() {
        use();
        return content;
      },
    }),
  );

const app = (config: Parameters<typeof provideConfig>[0], content: () => ReturnType<typeof h>) =>
  providing(() => {
    provideConfig(config);
  }, content);
const provider = (config: PaginatorConfig, content: () => ReturnType<typeof h>) =>
  providing(() => {
    providePaginatorConfig(config);
  }, content);

describe('Paginator config', () => {
  it('takes instance, nearest provider, app-wide provider, default in that order', () => {
    mountView(() =>
      app({ paginator: { siblingCount: 0, showEdges: true, pageSizeOptions: [7] } }, () =>
        provider({ siblingCount: 1, pageSizeOptions: [15] }, () =>
          provider({ showEdges: false }, () => full({ length: 1000, defaultPageIndex: 20, siblingCount: 3 })),
        ),
      ),
    );
    // The instance siblingCount 3 wins: a window of 7 without edges. The nearest provider showEdges is false.
    expect(itemCount()).toBe(7);
    expect(status()).toBe('301–315 of 1,000');
  });

  it('reads the app-wide key and then the defaults', () => {
    const first = mountView(() =>
      app({ paginator: { siblingCount: 1, showEdges: true } }, () =>
        full({ length: 1000, pageSize: 10, defaultPageIndex: 20 }),
      ),
    );
    expect(itemCount()).toBe(7);
    first.unmount();
    mountView(() => full({ length: 1000, pageSize: 10, defaultPageIndex: 20 }));
    expect(itemCount()).toBe(5);
  });

  it('does not hide the provider value with a boolean prop that is not written', () => {
    mountView(() =>
      provider({ showEdges: true, siblingCount: 1 }, () => full({ length: 1000, pageSize: 10, defaultPageIndex: 20 })),
    );
    expect(itemCount()).toBe(7);
    expect(document.querySelector('.cck-paginator__list > :first-child')?.textContent).toBe('1');
  });

  it('reads pageSize from the config', () => {
    mountView(() => provider({ pageSize: 20 }, () => full({ length: 100 })));
    expect(status()).toBe('1–20 of 100');
  });

  it('merges labels key by key and applies the two functions', () => {
    mountView(() =>
      app({ paginator: { labels: { pageSize: 'Rows', nextPage: 'Forward' } } }, () =>
        provider(
          {
            labels: {
              nextPage: 'Onward',
              range: (d) => `Showing ${d.format(d.start)} to ${d.format(d.end)} of ${d.format(d.length)}`,
              page: (d) => `P${String(d.page)}${d.current ? ' now' : ''}`,
            },
          },
          () => full({ length: 237, pageSize: 10, labels: { lastPage: 'End' } }),
        ),
      ),
    );
    expect(document.querySelector('.cck-paginator__page-size-label')?.textContent).toBe('Rows');
    expect(screen.getByRole('button', { name: 'Onward' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'End' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'First page' })).toBeDefined();
    expect(status()).toBe('Showing 1 to 10 of 237');
    expect(screen.getByRole('button', { name: 'P1 now' })).toBeDefined();
  });
});

describe('Paginator locale', () => {
  it('writes the range, the items and the options in the app locale', () => {
    mountView(() =>
      app({ locale: 'de-DE' }, () =>
        full({ length: 12480, pageSize: 1000, pageSizeOptions: [1000], defaultPageIndex: 1 }),
      ),
    );
    expect(status()).toBe('1.001–2.000 of 12.480');
    expect(document.querySelector('.cck-paginator__page-size')?.textContent).toBe('1.000');
  });

  it('writes Persian digits for fa-IR', () => {
    mountView(() => app({ locale: 'fa-IR' }, () => full({ length: 237, pageSize: 10 })));
    expect(status()).toBe('۱–۱۰ of ۲۳۷');
    expect(screen.getByRole('button', { name: 'Page ۲' }).textContent).toBe('۲');
  });
});
