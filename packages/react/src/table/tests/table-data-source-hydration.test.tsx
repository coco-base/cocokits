// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { ids, orders, OrdersHost, renderedIds } from './data-source-fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const noop = (): void => undefined;

async function hydrate(ui: React.ReactElement): Promise<{ container: HTMLElement; serverHtml: string }> {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(ui);
  const serverHtml = container.innerHTML;
  await act(async () => {
    render(ui, { container, hydrate: true });
    await Promise.resolve();
  });
  return { container, serverHtml };
}

describe('useTableData hydration', () => {
  it('hydrates a local data source under an app locale with no warning and leaves the markup unchanged', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container, serverHtml } = await hydrate(
      <ConfigProvider locale="sv-SE">
        <OrdersHost options={{ data: orders, defaultQuery: { pageSize: 10 } }} onSource={noop} />
      </ConfigProvider>,
    );
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(renderedIds()).toEqual(ids(1, 10));
  });

  it('hydrates a server data source with no rows, then calls load once and shows the rows', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const load = vi.fn(() => Promise.resolve({ rows: orders.slice(0, 10), length: 25 }));
    const { container, serverHtml } = await hydrate(
      <OrdersHost options={{ load, defaultQuery: { pageSize: 10 } }} onSource={noop} />,
    );
    expect(error).not.toHaveBeenCalled();
    expect(serverHtml).not.toContain('o01');
    expect(load).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(10);
  });
});
