// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Example } from './fixtures';

const itemsOf = (html: string): string[] => [...html.matchAll(/<div\b[^>]*role="treeitem"[^>]*>/g)].map((m) => m[0]);

describe('Tree on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the visible items with their ARIA, one tab stop and the start state', () => {
    const html = renderToString(
      <Example selectionMode="single" defaultExpandedKeys={['src']} defaultValue={['index']} />,
    );
    const items = itemsOf(html);
    expect(items).toHaveLength(7);
    expect(items[0]).toContain('aria-level="1"');
    expect(items[0]).toContain('aria-expanded="true"');
    expect(items[1]).toContain('aria-level="2"');
    expect(items[2]).toContain('aria-selected="true"');
    expect(items[2]).toContain('data-selected=""');
    expect(items[4]).toContain('aria-expanded="false"');
    expect(items[5]).toContain('aria-disabled="true"');
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain('role="tree"');
  });

  it('puts the tab stop on the selected node when none was active, and writes the level variable', () => {
    const html = renderToString(<Example selectionMode="single" defaultValue={['zeta']} strict={false} />);
    const stop = itemsOf(html).find((tag) => tag.includes('tabindex="0"'));
    expect(stop).toContain('data-testid="zeta"');
    expect(html).toContain('--tree-level:1');
  });

  it('renders the multiselectable root in the multiple mode only', () => {
    expect(renderToString(<Example selectionMode="multiple" />)).toContain('aria-multiselectable="true"');
    expect(renderToString(<Example selectionMode="single" />)).not.toContain('aria-multiselectable');
  });
});
