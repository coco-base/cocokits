import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { treeFixture } from './fixtures';

async function render(start: Parameters<typeof treeFixture>[0]): Promise<string> {
  const { Host } = treeFixture(start);
  return renderToString(createSSRApp({ render: () => h(Host) }));
}

const itemTags = (html: string): string[] =>
  [...html.matchAll(/<div\b[^>]*role="treeitem"[^>]*>/g)].map((match) => match[0]);

describe('Tree server render', () => {
  it('renders the visible items with their ARIA state and one tab stop', async () => {
    const html = await render({ mode: 'single', value: ['index'], expanded: ['src'] });
    const items = itemTags(html);
    expect(items).toHaveLength(6);
    expect(items[0]).toContain('aria-level="1"');
    expect(items[0]).toContain('aria-expanded="true"');
    expect(items[2]).toContain('aria-selected="true"');
    expect(items[2]).toContain('aria-level="2"');
    expect(items[3]).toContain('aria-expanded="false"');
    expect(items[5]).toContain('aria-expanded="false"');
    expect(items.filter((tag) => tag.includes('tabindex="0"'))).toHaveLength(1);
    expect(items[2]).toContain('tabindex="0"');
    expect(html).toMatch(/<div aria-label="Files" class="cck-tree" role="tree" tabindex="-1"/);
  });

  it('writes the level variable and marks an own-disabled item', async () => {
    const html = await render({ expanded: ['src'] });
    expect(itemTags(html)[1]).toContain('--tree-level:2');
    expect(itemTags(html)[4]).toContain('aria-disabled="true"');
  });

  it('writes aria-multiselectable in multiple mode only', async () => {
    expect(await render({ mode: 'multiple' })).toContain('aria-multiselectable="true"');
    expect(await render({ mode: 'single' })).not.toContain('aria-multiselectable');
  });

  it('renders a mixed folder with aria-checked and data-indeterminate, and a hidden checkbox outside multiple', async () => {
    const html = await render({
      mode: 'multiple',
      checkbox: true,
      value: ['main'],
      expanded: ['src'],
      root: { 'aria-label': 'Files', bubbleSelect: true },
    });
    const src = itemTags(html)[0] ?? '';
    expect(src).toContain('aria-checked="mixed"');
    expect(src).toContain('data-indeterminate');
    expect(src).not.toContain('aria-selected');
    expect(html).toContain('class="cck-tree__item-checkbox"');
    expect(await render({ mode: 'single', checkbox: true })).toMatch(/<span[^>]*cck-tree__item-checkbox[^>]*hidden/);
  });
});
