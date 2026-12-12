// @vitest-environment node
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import type { TableData } from '../index';
import { ids, orders, OrdersHost, type Order } from './data-source-fixtures';

const noop = (): void => undefined;

const render = (props: Record<string, unknown>, locale?: string): Promise<string> =>
  renderToString(
    createSSRApp(
      defineComponent({
        setup() {
          if (locale !== undefined) provideConfig({ locale });
          return () => h(OrdersHost, { onSource: noop, ...props } as never);
        },
      }),
    ),
  );

describe('useTableData on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the first page of local rows in the order of the app locale', async () => {
    const html = await render(
      {
        options: {
          data: [{ id: 'z' }, { id: 'ä' }],
          defaultQuery: { sort: { column: 'id', direction: 'ascending' } },
        },
      },
      'sv-SE',
    );
    expect(html.indexOf('>z<')).toBeLessThan(html.indexOf('>ä<'));
  });

  it('renders the first page and the parity of each row', async () => {
    const html = await render({ options: { data: orders, defaultQuery: { pageSize: 3 } } });
    expect(ids(1, 3).every((id) => html.includes(`>${id}<`))).toBe(true);
    expect(html).not.toContain('>o04<');
    expect([...html.matchAll(/data-parity="(\w+)"/g)].map((match) => match[1])).toEqual(['even', 'odd', 'even']);
  });

  it('renders no rows and loading false for a server data source and never calls load', async () => {
    const load = vi.fn(() => Promise.resolve({ rows: orders, length: 25 }));
    let found: TableData<Order> | undefined;
    const html = await render({
      options: { load, defaultQuery: { pageSize: 10 } },
      onSource: (source: TableData<Order>) => {
        found = source;
      },
    });
    expect(load).not.toHaveBeenCalled();
    expect([found?.rows.value, found?.length.value, found?.loading.value]).toEqual([[], 0, false]);
    expect(html).not.toContain('<th scope="row"');
    expect(html).not.toContain('o01');
  });
});
