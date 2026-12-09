// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Trail } from './fixtures';
import { Breadcrumb } from '../index';

describe('Breadcrumb on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders every class, the name, aria-current, aria-hidden and the default icons', () => {
    const html = renderToString(
      <Breadcrumb.Root>
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/">Home</Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Ellipsis />
          </Breadcrumb.Item>
          <Breadcrumb.Item>
            <Breadcrumb.Page>Here</Breadcrumb.Page>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>,
    );
    expect(html).toMatch(/<nav\b(?=[^>]*class="cck-breadcrumb")(?=[^>]*aria-label="Breadcrumb")/);
    for (const part of ['list', 'item', 'link', 'page', 'separator', 'ellipsis']) {
      expect(html).toContain(`cck-breadcrumb__${part}`);
    }
    expect(html).toMatch(/<span\b(?=[^>]*class="cck-breadcrumb__page")(?=[^>]*aria-current="page")/);
    expect(html).toMatch(/<li\b(?=[^>]*class="cck-breadcrumb__separator")(?=[^>]*aria-hidden="true")/);
    expect(html).toMatch(/<span\b(?=[^>]*class="cck-breadcrumb__ellipsis")(?=[^>]*aria-hidden="true")/);
    expect(html).toContain('data-icon="chevron-right"');
    expect(html).toContain('data-icon="more"');
  });

  it('renders the same trail twice', () => {
    expect(renderToString(<Trail />)).toBe(renderToString(<Trail />));
  });
});
