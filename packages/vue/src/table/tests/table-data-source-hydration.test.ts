// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { createSSRApp, defineComponent, h, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import type { TableDataOptions } from '../index';
import { flush, ids, orders, OrdersHost, renderedIds, type Order } from './data-source-fixtures';

let mounted: App | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const noop = (): void => undefined;

const makeApp = (options: TableDataOptions<Order>, locale?: string): App =>
  createSSRApp(
    defineComponent({
      setup() {
        if (locale !== undefined) provideConfig({ locale });
        return () => h(OrdersHost, { options, onSource: noop });
      },
    }),
  );

async function hydrate(
  options: TableDataOptions<Order>,
  locale?: string,
): Promise<{ container: HTMLElement; serverHtml: string }> {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = await renderToString(makeApp(options, locale));
  const serverHtml = container.innerHTML;
  mounted = makeApp(options, locale);
  mounted.mount(container);
  await flush();
  return { container, serverHtml };
}

describe('useTableData hydration', () => {
  it('hydrates a local data source under an app locale with no warning and leaves the markup unchanged', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container, serverHtml } = await hydrate({ data: orders, defaultQuery: { pageSize: 10 } }, 'sv-SE');
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(renderedIds()).toEqual(ids(1, 10));
  });

  it('hydrates a server data source with no rows, then calls load once and shows the rows', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const load = vi.fn(() => Promise.resolve({ rows: orders.slice(0, 10), length: 25 }));
    const { container, serverHtml } = await hydrate({ load, defaultQuery: { pageSize: 10 } });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(serverHtml).not.toContain('o01');
    expect(load).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(10);
  });
});
