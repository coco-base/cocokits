// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Paginator, PaginatorConfigProvider } from '../index';
import { Full, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const itemCount = (): number => document.querySelectorAll('.cck-paginator__list > *').length;

describe('Paginator config', () => {
  it('takes instance, nearest provider, app-wide provider, default in that order', () => {
    render(
      <ConfigProvider paginator={{ siblingCount: 0, showEdges: true, pageSizeOptions: [7] }}>
        <PaginatorConfigProvider siblingCount={1} pageSizeOptions={[15]}>
          <PaginatorConfigProvider showEdges={false}>
            <Full length={1000} defaultPageIndex={20} siblingCount={3} />
          </PaginatorConfigProvider>
        </PaginatorConfigProvider>
      </ConfigProvider>,
    );
    // The instance siblingCount 3 wins: a window of 7 without edges.
    expect(itemCount()).toBe(7);
    expect(screen.getByRole('status').textContent).toBe('301–315 of 1,000');
  });

  it('reads the app-wide key and then the defaults', () => {
    const { unmount } = render(
      <ConfigProvider paginator={{ siblingCount: 1, showEdges: true }}>
        <Full length={1000} pageSize={10} defaultPageIndex={20} />
      </ConfigProvider>,
    );
    expect(itemCount()).toBe(7);
    unmount();
    render(<Full length={1000} pageSize={10} defaultPageIndex={20} />);
    expect(itemCount()).toBe(5);
  });

  it('reads pageSize from the config', () => {
    render(
      <PaginatorConfigProvider pageSize={20}>
        <Full length={100} />
      </PaginatorConfigProvider>,
    );
    expect(screen.getByRole('status').textContent).toBe('1–20 of 100');
  });

  it('merges labels key by key and applies the two functions', () => {
    render(
      <ConfigProvider paginator={{ labels: { pageSize: 'Rows', nextPage: 'Forward' } }}>
        <PaginatorConfigProvider
          labels={{
            nextPage: 'Onward',
            range: (d) => `Showing ${d.format(d.start)} to ${d.format(d.end)} of ${d.format(d.length)}`,
            page: (d) => `P${String(d.page)}${d.current ? ' now' : ''}`,
          }}
        >
          <Full length={237} pageSize={10} labels={{ lastPage: 'End' }} />
        </PaginatorConfigProvider>
      </ConfigProvider>,
    );
    expect(document.querySelector('.cck-paginator__page-size-label')?.textContent).toBe('Rows');
    expect(screen.getByRole('button', { name: 'Onward' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'End' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'First page' })).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('Showing 1 to 10 of 237');
    expect(screen.getByRole('button', { name: 'P1 now' })).toBeDefined();
  });
});

describe('Paginator locale', () => {
  it('writes the range, the items and the options in the app locale', () => {
    render(
      <ConfigProvider locale="de-DE">
        <Full length={12480} pageSize={1000} pageSizeOptions={[1000]} defaultPageIndex={1} />
      </ConfigProvider>,
    );
    expect(screen.getByRole('status').textContent).toBe('1.001–2.000 of 12.480');
    expect(document.querySelector('.cck-paginator__page-size')?.textContent).toBe('1.000');
  });

  it('writes Persian digits for fa-IR', () => {
    render(
      <ConfigProvider locale="fa-IR">
        <Full length={237} pageSize={10} />
      </ConfigProvider>,
    );
    expect(screen.getByRole('status').textContent).toBe('۱–۱۰ of ۲۳۷');
    expect(screen.getByRole('button', { name: 'Page ۲' }).textContent).toBe('۲');
  });
});

describe('Paginator parts', () => {
  it('passes render and refs through', () => {
    render(
      <Paginator.Root length={10} pageSize={5} render={<section data-x="1" />}>
        <Paginator.RangeLabel />
      </Paginator.Root>,
    );
    const root = document.querySelector('section');
    expect(root?.className).toBe('cck-paginator');
    expect(root?.getAttribute('data-x')).toBe('1');
  });
});
