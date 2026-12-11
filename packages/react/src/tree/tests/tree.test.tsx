// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tree } from '../index';
import { Example, indicator, item, keys } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Tree parts', () => {
  it('renders the root and each item with their classes, elements and direct-child items', () => {
    render(<Example defaultExpandedKeys={['src']} />);
    const root = screen.getByRole('tree');
    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe('cck-tree');
    const items = [...root.querySelectorAll('.cck-tree__item')];
    expect(items).toHaveLength(7);
    items.forEach((element) => {
      expect(element.tagName).toBe('DIV');
      expect(element.parentElement).toBe(root);
    });
    const indicators = [...root.querySelectorAll('.cck-tree__item-indicator')];
    expect(indicators).toHaveLength(7);
    indicators.forEach((element) => {
      expect(element.tagName).toBe('SPAN');
    });
  });

  it.each([
    ['none', null],
    ['single', null],
    ['multiple', 'true'],
  ] as const)('sets the root attributes in the %s mode', (selectionMode, multiselectable) => {
    render(<Example selectionMode={selectionMode} />);
    const root = screen.getByRole('tree');
    expect(root.getAttribute('role')).toBe('tree');
    expect(root.getAttribute('tabindex')).toBe('-1');
    expect(root.getAttribute('aria-multiselectable')).toBe(multiselectable);
  });

  it('gives the loop exactly the visible nodes, in order, with their text', () => {
    render(<Example defaultExpandedKeys={['src']} />);
    expect(keys()).toEqual(['src', 'app', 'index', 'docs', 'lazy', 'locked', 'zeta']);
    expect(item('index').textContent).toBe('index.ts');
    expect(item('app').getAttribute('aria-level')).toBe('2');
    expect(item('app').getAttribute('aria-setsize')).toBe('2');
    expect(item('index').getAttribute('aria-posinset')).toBe('2');
    expect(item('app').style.getPropertyValue('--tree-level')).toBe('2');
  });

  it('states expandable, open, selected and disabled nodes with ARIA and data attributes', () => {
    render(<Example defaultExpandedKeys={['src']} defaultValue={['index', 'docs']} selectionMode="multiple" />);
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(item('src').hasAttribute('data-expanded')).toBe(true);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(item('docs').hasAttribute('data-expandable')).toBe(true);
    expect(item('docs').hasAttribute('data-expanded')).toBe(false);
    expect(item('lazy').getAttribute('aria-expanded')).toBe('false');
    expect(item('index').hasAttribute('aria-expanded')).toBe(false);
    expect(item('index').getAttribute('aria-selected')).toBe('true');
    expect(item('index').hasAttribute('data-selected')).toBe(true);
    expect(item('zeta').getAttribute('aria-selected')).toBe('false');
    expect(item('locked').getAttribute('aria-disabled')).toBe('true');
    expect(item('locked').hasAttribute('data-disabled')).toBe(true);
    expect(item('locked').hasAttribute('aria-selected')).toBe(false);
  });

  it('writes no aria-selected in the none mode', () => {
    render(<Example defaultValue={['zeta']} />);
    expect(item('zeta').hasAttribute('aria-selected')).toBe(false);
    expect(item('zeta').hasAttribute('data-selected')).toBe(false);
  });

  it('shows the indicator state: hidden on a leaf, open with its node, a default icon or own content', () => {
    render(<Example defaultExpandedKeys={['src']} />);
    expect(indicator('zeta').getAttribute('aria-hidden')).toBe('true');
    expect(indicator('zeta').hasAttribute('hidden')).toBe(true);
    expect(indicator('src').hasAttribute('hidden')).toBe(false);
    expect(indicator('src').hasAttribute('data-expanded')).toBe(true);
    expect(indicator('docs').hasAttribute('data-expanded')).toBe(false);
    expect(indicator('src').querySelector('svg')).not.toBeNull();
  });

  it('shows the content of an indicator in place of the icon', () => {
    render(
      <Tree.Root<{ id: string }> aria-label="One" items={[{ id: 'a' }]} getKey={(i) => i.id} getChildren={() => []}>
        {(nodes) =>
          nodes.map((node) => (
            <Tree.Item key={node.key} node={node} expandable>
              <Tree.ItemIndicator data-testid="own">open</Tree.ItemIndicator>
            </Tree.Item>
          ))
        }
      </Tree.Root>,
    );
    expect(screen.getByTestId('own').textContent).toBe('open');
    expect(screen.getByTestId('own').querySelector('svg')).toBeNull();
  });

  it('keeps node, disabled, expandable, textValue, items and selectionMode off the DOM as attributes', () => {
    render(<Example selectionMode="single" />);
    const names = ['node', 'disabled', 'expandable', 'textvalue', 'items', 'selectionmode', 'getkey', 'getchildren'];
    [screen.getByRole('tree'), ...screen.getAllByRole('treeitem')].forEach((element) => {
      names.forEach((name) => {
        expect(element.getAttribute(name)).toBeNull();
      });
    });
  });

  it('puts exactly one tab stop on the first enabled node, then on the first selected one', () => {
    const { rerender } = render(<Example />);
    expect(document.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(item('src').getAttribute('tabindex')).toBe('0');
    rerender(<Example selectionMode="single" defaultValue={['zeta']} />);
    expect(document.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  it('renders another element through render, on the root and on an item', () => {
    render(
      <Tree.Root<{ id: string }>
        aria-label="List"
        items={[{ id: 'a' }]}
        getKey={(i) => i.id}
        getChildren={() => []}
        render={<ul />}
      >
        {(nodes) => nodes.map((node) => <Tree.Item key={node.key} node={node} render={<li />} />)}
      </Tree.Root>,
    );
    expect(screen.getByRole('tree').tagName).toBe('UL');
    expect(screen.getByRole('treeitem').tagName).toBe('LI');
  });

  it('throws a clear error for an item outside a root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Tree.Item node={{ key: 'a' } as never} />)).toThrow('<Tree.Item> must be placed within');
  });
});
