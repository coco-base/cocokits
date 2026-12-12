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

  it('renders a mixed folder of a cascading tree: aria-checked mixed, data-indeterminate and the checkboxes', () => {
    const html = renderToString(
      <Example
        selectionMode="multiple"
        propagateSelect
        bubbleSelect
        checkbox
        defaultExpandedKeys={['src', 'app']}
        defaultValue={['main']}
      />,
    );
    const items = itemsOf(html);
    const app = items.find((tag) => tag.includes('data-testid="app"'));
    const src = items.find((tag) => tag.includes('data-testid="src"'));
    const main = items.find((tag) => tag.includes('data-testid="main"'));
    expect(app).toContain('aria-checked="mixed"');
    expect(app).toContain('data-indeterminate=""');
    expect(src).toContain('aria-checked="mixed"');
    expect(main).toContain('aria-checked="true"');
    expect(items.some((tag) => tag.includes('aria-selected'))).toBe(false);
    expect(html).toMatch(/<span[^>]*aria-hidden="true"[^>]*data-selected=""[^>]*>/);
    expect(html.match(/<span[^>]*item-checkbox[^>]*>/g)?.some((tag) => tag.includes(' hidden'))).toBe(false);
  });

  it('hides the checkbox outside the multiple mode', () => {
    const html = renderToString(<Example selectionMode="single" checkbox />);
    expect(html.match(/<span[^>]*item-checkbox[^>]*>/g)?.every((tag) => tag.includes(' hidden=""'))).toBe(true);
  });
});
