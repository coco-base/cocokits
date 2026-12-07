// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { createSSRApp, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tableView, type TableViewOptions } from './fixtures';

const OPTIONS: TableViewOptions = {
  root: { defaultSort: { column: 'total', direction: 'descending' }, defaultExpandedKeys: ['a'] },
};

let mounted: App | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const makeApp = (options: TableViewOptions): App => createSSRApp({ render: tableView(options) });
const tags = (html: string, pattern: RegExp): string[] => [...html.matchAll(pattern)].map((match) => match[0]);

describe('Table server render', () => {
  it('renders the start sort, the open row and the hidden detail row', async () => {
    const html = await renderToString(makeApp(OPTIONS));
    const headers = tags(html, /<th\b[^>]*cck-table__header-cell[^>]*>/g);
    expect(headers[1]).toContain('aria-sort="descending"');
    expect(headers[0]).not.toContain('aria-sort');
    const triggers = tags(html, /<button\b[^>]*cck-table__expand-trigger[^>]*>/g);
    expect(triggers[0]).toContain('aria-expanded="true"');
    expect(triggers[1]).toContain('aria-expanded="false"');
    const details = tags(html, /<tr\b[^>]*cck-table__detail-row[^>]*>/g);
    expect(details[0]).not.toMatch(/\shidden(?=[\s>=])/);
    expect(details[1]).toMatch(/\shidden(?=[\s>=])/);
    expect(details[0]).toContain(/aria-controls="([^"]+)"/.exec(triggers[0] ?? '')?.[1] ?? 'missing');
  });
});

describe('Table hydration', () => {
  it('hydrates the server markup without a message and leaves it unchanged, then a click sorts', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp(OPTIONS));
    const serverHtml = container.innerHTML;
    mounted = makeApp(OPTIONS);
    mounted.mount(container);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    const name = container.querySelector<HTMLElement>('.cck-table__sort-trigger');
    if (!name) throw new Error('no trigger');
    await userEvent.click(name);
    expect(name.closest('th')?.getAttribute('aria-sort')).toBe('ascending');
    expect(container.querySelectorAll('[aria-sort]')).toHaveLength(1);
  });
});
