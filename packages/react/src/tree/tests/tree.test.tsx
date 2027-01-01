// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef, type ReactElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tree, type TreeItemState, type TreeNode, type TreeRenderProps } from '../index';
import { Example, files, getChildren, getKey, indicator, item, keys } from './fixtures';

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

  it('types the nodes the children function gets by the type of the items', () => {
    render(
      <Tree.Root aria-label="Files" items={files} getKey={getKey} getChildren={getChildren}>
        {(nodes) =>
          nodes.map((node) => {
            // @ts-expect-error an item of `files` has no field `nope`
            expect(node.item.nope).toBeUndefined();
            return (
              <Tree.Item key={node.key} node={node}>
                {node.item.name}
              </Tree.Item>
            );
          })
        }
      </Tree.Root>,
    );
    expect(screen.getAllByRole('treeitem').map((element) => element.textContent)).toEqual(
      files.map((file) => file.name),
    );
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

describe('Tree item parts with render', () => {
  const cascading = (row: (node: TreeNode) => ReactNode): ReactElement => (
    <Tree.Root
      aria-label="Files"
      items={files}
      getKey={getKey}
      getChildren={getChildren}
      selectionMode="multiple"
      propagateSelect
      bubbleSelect
      defaultValue={['main']}
      defaultExpandedKeys={['src']}
    >
      {(nodes) => nodes.map((node) => row(node))}
    </Tree.Root>
  );

  it('renders another element for the indicator and the checkbox, with the props, the icon and both refs', () => {
    const partRef = createRef<HTMLSpanElement>();
    const elementRef = createRef<HTMLElement>();
    render(
      cascading((node) => (
        <Tree.Item key={node.key} node={node} data-testid={node.key}>
          <Tree.ItemIndicator
            className="own"
            ref={node.key === 'src' ? partRef : undefined}
            render={<i ref={node.key === 'src' ? elementRef : undefined} />}
          />
          <Tree.ItemCheckbox render={(props) => <b {...props} />}>x</Tree.ItemCheckbox>
        </Tree.Item>
      )),
    );
    const sign = item('src').querySelector('.cck-tree__item-indicator') ?? item('src');
    expect(sign.tagName).toBe('I');
    expect(sign.classList.contains('own')).toBe(true);
    expect(sign.getAttribute('aria-hidden')).toBe('true');
    expect(sign.querySelector('svg')).not.toBeNull();
    expect(partRef.current).toBe(sign);
    expect(elementRef.current).toBe(sign);
    const box = item('src').querySelector('.cck-tree__item-checkbox');
    expect(box?.tagName).toBe('B');
    expect(box?.textContent).toBe('x');
    fireEvent.click(sign);
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
  });

  it('gives render of the item, the indicator and the checkbox the state of the node, indeterminate too', () => {
    const seen: Record<string, TreeItemState> = {};
    const saw =
      (part: string, key: string, Tag: 'div' | 'span') =>
      (props: TreeRenderProps, state: TreeItemState): ReactElement => {
        seen[`${part} ${key}`] = state;
        return <Tag {...props} />;
      };
    render(
      cascading((node) => (
        <Tree.Item key={node.key} node={node} render={saw('item', node.key, 'div')}>
          <Tree.ItemIndicator render={saw('indicator', node.key, 'span')} />
          <Tree.ItemCheckbox render={saw('checkbox', node.key, 'span')} />
        </Tree.Item>
      )),
    );
    const src = { expandable: true, expanded: true, selected: false, disabled: false, indeterminate: true };
    const docs = { ...src, expanded: false, indeterminate: false };
    for (const part of ['item', 'indicator', 'checkbox']) {
      expect(seen[`${part} src`]).toEqual(src);
      expect(seen[`${part} docs`]).toEqual(docs);
    }
  });
});
