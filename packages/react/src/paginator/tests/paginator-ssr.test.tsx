// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Example, Full } from './fixtures';

describe('Paginator on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the default layout with its final markup', () => {
    const html = renderToString(<Example defaultPageIndex={2} />);
    expect(html).toContain('class="cck-paginator"');
    expect(html).toMatch(/<span\b(?=[^>]*class="cck-paginator__page-size-label")(?=[^>]*aria-hidden="true")/);
    expect(html).toMatch(/<div\b(?=[^>]*class="cck-paginator__range-label")(?=[^>]*role="status")[^>]*>21–30 of 237</);
    expect(html).toMatch(/<nav\b(?=[^>]*class="cck-paginator__controls")(?=[^>]*aria-label="Pagination")/);
    expect(html).toMatch(/<button\b(?=[^>]*aria-current="page")(?=[^>]*data-current="")[^>]*>3</);
    expect(html).toContain('aria-label="Items per page"');
  });

  it('writes the numbers in the locale of the app', () => {
    const html = renderToString(
      <ConfigProvider locale="de-DE">
        <Full length={12480} pageSizeOptions={[10]} pageSize={10} />
      </ConfigProvider>,
    );
    expect(html).toContain('1–10 of 12.480');
  });

  it('marks first and previous disabled on page 0', () => {
    const html = renderToString(<Example />);
    const first = /<button\b[^>]*aria-label="First page"[^>]*>/.exec(html)?.[0] ?? '';
    expect(first).toContain('aria-disabled="true"');
    expect(first).toContain('tabindex="-1"');
    expect(first).toContain('data-disabled=""');
    expect(first).not.toMatch(/\sdisabled(=|\s|>)/);
  });

  it('draws the window centred on the current page on the first draw', () => {
    const html = renderToString(<Example defaultPageIndex={3} />);
    const pages = [...html.matchAll(/aria-label="Page (\d+)"/g)].map((match) => match[1]);
    expect(pages).toEqual(['2', '3', '4', '5', '6']);
  });
});
