import { Component, signal, type Provider } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CCK_PAGINATOR_CONFIG,
  CckPaginatorImports,
  provideCckPaginatorConfig,
  type CckPaginatorConfig,
} from '../index';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckPaginatorImports],
  template: `<cck-paginator
    [length]="12480"
    [pageIndex]="1"
    [siblingCount]="siblingCount()"
    [showEdges]="showEdges()"
    [labels]="labels()"
    [pageSizeOptions]="options()"
    [pageSize]="pageSize()"
    showPageLinks
  />`,
})
class Host {
  readonly siblingCount = signal<number | undefined>(undefined);
  readonly showEdges = signal<boolean | undefined>(undefined);
  readonly labels = signal<CckPaginatorConfig['labels']>(undefined);
  readonly options = signal<readonly number[] | undefined>(undefined);
  readonly pageSize = signal<number | undefined>(undefined);
}

const provider = (config: CckPaginatorConfig): Provider => provideCckPaginatorConfig(config);
const appWide = (config: CckPaginatorConfig): Provider => provideCckConfig({ paginator: config });
const items = (container: Element): string[] =>
  [...container.querySelectorAll('.cck-paginator__item')].map((item) => item.textContent.trim());

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('Paginator config', () => {
  it('uses the built-in defaults: 50 per page, two siblings, no edges', async () => {
    const { container } = await render(Host);
    expect(screen.getByRole('status').textContent.trim()).toBe('51–100 of 12,480');
    expect(items(container)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('reads the app-wide key for siblingCount', async () => {
    const { container } = await render(Host, { providers: [appWide({ siblingCount: 0 })] });
    expect(items(container)).toEqual(['2']);
  });

  it('orders instance, nearest provider, app-wide provider, default for siblingCount', async () => {
    const { container, fixture } = await render(Host, {
      providers: [appWide({ siblingCount: 0 }), provider({ siblingCount: 1 })],
    });
    expect(items(container)).toEqual(['1', '2', '3']);
    fixture.componentInstance.siblingCount.set(2);
    await fixture.whenStable();
    expect(items(container)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('takes showEdges, pageSizeOptions and pageSize from the config and lets an instance value win', async () => {
    const { container, fixture } = await render(Host, {
      providers: [provider({ showEdges: true, siblingCount: 1, pageSizeOptions: [10, 20], pageSize: 20 })],
    });
    expect(items(container)).toEqual(['1', '2', '3', '4', '5', '624']);
    expect(container.querySelectorAll('.cck-paginator__ellipsis')).toHaveLength(1);
    expect(screen.getByRole('combobox').textContent.trim()).toBe('20');
    fixture.componentInstance.pageSize.set(10);
    fixture.componentInstance.showEdges.set(false);
    await fixture.whenStable();
    expect(screen.getByRole('combobox').textContent.trim()).toBe('10');
    expect(container.querySelectorAll('.cck-paginator__ellipsis')).toHaveLength(0);
  });

  it('merges labels key by key over the levels', async () => {
    const { container, fixture } = await render(Host, {
      providers: [
        appWide({ labels: { controls: 'Pages', nextPage: 'Forward' } }),
        provider({ labels: { nextPage: 'Onward', previousPage: 'Back' } }),
      ],
    });
    fixture.componentInstance.labels.set({ lastPage: 'End', pageSize: 'Rows' });
    await fixture.whenStable();
    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Onward' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
    expect(container.querySelector('.cck-paginator__page-size-label')?.textContent.trim()).toBe('Rows');
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeTruthy();
  });

  it('writes the range and page texts from the label functions with the locale formatter', async () => {
    const { container } = await render(Host, {
      providers: [
        provider({
          labels: {
            range: (d) => `Showing ${d.format(d.start)} to ${d.format(d.end)} of ${d.format(d.length)}`,
            page: (d) => `Go to ${d.format(d.page)}`,
          },
        }),
      ],
    });
    expect(screen.getByRole('status').textContent.trim()).toBe('Showing 51 to 100 of 12,480');
    expect(container.querySelector('.cck-paginator__item')?.getAttribute('aria-label')).toBe('Go to 1');
  });

  it('turns layout parts on from the config', async () => {
    const { container } = await render(Host, {
      providers: [provider({ hidePageSize: true, hideRangeLabel: true, showFirstLastButtons: true })],
    });
    expect(container.querySelector('.cck-paginator__page-size')).toBeNull();
    expect(container.querySelector('.cck-paginator__range-label')).toBeNull();
    expect(container.querySelector('.cck-paginator__first')).not.toBeNull();
  });

  it('exports the token and accepts a raw useValue', async () => {
    const { container } = await render(Host, {
      providers: [{ provide: CCK_PAGINATOR_CONFIG, useValue: { showPageLinks: false, siblingCount: 4 } }],
    });
    expect(items(container)).toHaveLength(9);
  });
});

describe('Paginator locale', () => {
  it('writes the item numbers, the option texts and the range in the app locale', async () => {
    const user = userEvent.setup();
    const { container } = await render(Host, {
      providers: [provideCckConfig({ locale: 'de-DE', paginator: { pageSizeOptions: [10, 20] } })],
    });
    expect(screen.getByRole('status').textContent.trim()).toBe('11–20 of 12.480');
    await user.click(screen.getByRole('combobox'));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent.trim())).toEqual(['10', '20']);
    expect(items(container)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('writes Persian digits for fa-IR', async () => {
    const { container } = await render(Host, { providers: [provideCckConfig({ locale: 'fa-IR' })] });
    expect(screen.getByRole('status').textContent.trim()).toContain('۱۲٬۴۸۰');
    expect(items(container)[0]).toBe('۱');
    expect(container.querySelector('.cck-paginator__item')?.getAttribute('aria-label')).toBe('Page ۱');
  });
});
