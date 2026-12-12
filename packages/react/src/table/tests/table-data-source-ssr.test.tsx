// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { ids, orders, OrdersHost, type Order } from './data-source-fixtures';
import type { TableData } from '../index';

const noop = (): void => undefined;

describe('useTableData on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the first page of local rows in the order of the app locale', () => {
    const html = renderToString(
      <ConfigProvider locale="sv-SE">
        <OrdersHost
          options={{
            data: [{ id: 'z' }, { id: 'ä' }] as never,
            defaultQuery: { sort: { column: 'id', direction: 'ascending' } },
          }}
          onSource={noop}
        />
      </ConfigProvider>,
    );
    expect(html.indexOf('>z<')).toBeLessThan(html.indexOf('>ä<'));
  });

  it('renders the first page and the parity of each row', () => {
    const html = renderToString(
      <OrdersHost options={{ data: orders, defaultQuery: { pageSize: 3 } }} onSource={noop} />,
    );
    expect(ids(1, 3).every((id) => html.includes(`>${id}<`))).toBe(true);
    expect(html).not.toContain('>o04<');
    expect([...html.matchAll(/data-parity="(\w+)"/g)].map((match) => match[1])).toEqual(['even', 'odd', 'even']);
  });

  it('renders no rows and loading false for a server data source and never calls load', () => {
    const load = vi.fn(() => Promise.resolve({ rows: orders, length: 25 }));
    let latest: TableData<Order> | undefined;
    const html = renderToString(
      <OrdersHost
        options={{ load, defaultQuery: { pageSize: 10 } }}
        onSource={(source) => {
          latest = source;
        }}
      />,
    );
    expect(load).not.toHaveBeenCalled();
    expect([latest?.rows, latest?.length, latest?.loading]).toEqual([[], 0, false]);
    expect(html).not.toContain('<th scope="row"');
    expect(html).not.toContain('o01');
  });
});
