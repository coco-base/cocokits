import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { collapsibleView, type CollapsibleViewOptions } from './fixtures';

async function render(options: CollapsibleViewOptions): Promise<string> {
  return renderToString(createSSRApp({ render: collapsibleView(options) }));
}
const tag = (html: string, pattern: RegExp): string => pattern.exec(html)?.[0] ?? '';
const hidden = /\shidden(?=[\s>=])/;

describe('Collapsible server render', () => {
  it('renders the classes, state, ARIA and ids, with the closed content hidden and empty', async () => {
    const html = await render({});
    const trigger = tag(html, /<button\b[^>]*cck-collapsible__trigger[^>]*>/);
    const content = tag(html, /<div\b[^>]*cck-collapsible__content[^>]*>/);
    expect(tag(html, /<div\b[^>]*class="cck-collapsible"[^>]*>/)).toContain('data-state="closed"');
    expect(trigger).toContain('aria-expanded="false"');
    expect(trigger).toContain('type="button"');
    const id = /aria-controls="([^"]+)"/.exec(trigger)?.[1] ?? 'missing';
    expect(content).toContain(`id="${id}"`);
    expect(content).toMatch(hidden);
    expect(content).toContain('data-state="closed"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('Rates');
    expect(html).not.toContain('--collapsible-content');
  });

  it('renders the children and no hidden when open', async () => {
    const html = await render({ root: { defaultOpen: true } });
    expect(tag(html, /<button\b[^>]*cck-collapsible__trigger[^>]*>/)).toContain('aria-expanded="true"');
    expect(tag(html, /<div\b[^>]*cck-collapsible__content[^>]*>/)).not.toMatch(hidden);
    expect(html).toContain('Rates');
  });

  it('keeps the children of closed content with forceMount, and renders the disabled markers', async () => {
    const html = await render({ root: { disabled: true }, content: { forceMount: true } });
    expect(html).toContain('Rates');
    const trigger = tag(html, /<button\b[^>]*cck-collapsible__trigger[^>]*>/);
    expect(trigger).toMatch(/\sdisabled(?=[\s>=])/);
    expect(trigger).toMatch(/\sdata-disabled(?=[\s>=])/);
  });
});
