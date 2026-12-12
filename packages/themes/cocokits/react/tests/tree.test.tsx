// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tree as BaseTree, type TreeNode, type TreeNodeConfig } from '@cocokits/react/tree';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Tree, type TreeItemColor, type TreeSize } from '../src/index';
import { themed } from './helpers';

interface Entry {
  readonly id: string;
  readonly children?: readonly Entry[];
}

const entries: readonly Entry[] = [{ id: 'src', children: [{ id: 'app' }] }, { id: 'lock' }];
const getKey = (entry: Entry): string => entry.id;
const getChildren = (entry: Entry): readonly Entry[] | undefined => entry.children;

interface ExampleProps {
  readonly size?: TreeSize | null;
  readonly color?: TreeItemColor | null;
  readonly nodeConfig?: (node: TreeNode<Entry>) => TreeNodeConfig;
}

const example = ({ size, color, nodeConfig }: ExampleProps = {}): ReactElement => (
  <Tree.Root<Entry>
    aria-label="Files"
    size={size}
    items={entries}
    getKey={getKey}
    getChildren={getChildren}
    nodeConfig={nodeConfig}
    defaultExpandedKeys={['src']}
  >
    {(nodes) =>
      nodes.map((node) => (
        <Tree.Item key={node.key} node={node} color={color}>
          <Tree.ItemIndicator />
          {node.item.id}
        </Tree.Item>
      ))
    }
  </Tree.Root>
);

const options = cocokitsThemeConfig.components.tree;
const root = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-tree');
  if (!element) throw new Error('no .cck-tree');
  return element;
};
const item = (text: string): HTMLElement => {
  const found = [...document.querySelectorAll<HTMLElement>('.cck-tree__item')].find((el) =>
    el.textContent.includes(text),
  );
  if (!found) throw new Error(`no item ${text}`);
  return found;
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('theme tree', () => {
  it('has displayNames and shares the base indicator', () => {
    expect(Tree.Root.displayName).toBe('Tree.Root');
    expect(Tree.Item.displayName).toBe('Tree.Item');
    expect(Tree.ItemIndicator).toBe(BaseTree.ItemIndicator);
    expect(Tree.ItemCheckbox).toBe(BaseTree.ItemCheckbox);
    expect(Object.keys(Tree).sort()).toEqual(Object.keys(BaseTree).sort());
  });

  it('renders the config defaults', () => {
    render(themed(example()));
    expect(root().getAttribute('data-size')).toBe(options.size.default);
    expect(item('src').getAttribute('data-color')).toBe(options.color.default);
  });

  it.each(options.size.values)('the size prop renders data-size %s', (value) => {
    render(themed(example({ size: value })));
    expect(root().getAttribute('data-size')).toBe(value);
  });

  it.each(options.color.values)('the color prop renders data-color %s', (value) => {
    render(themed(example({ color: value })));
    expect(item('src').getAttribute('data-color')).toBe(value);
  });

  it('null removes the attribute', () => {
    render(themed(example({ size: null, color: null })));
    expect(root().hasAttribute('data-size')).toBe(false);
    expect(item('src').hasAttribute('data-color')).toBe(false);
  });

  it('the provider override wins over the default', () => {
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ tree: { size: 'lg', color: 'danger' } }}>
        {example()}
      </ThemeProvider>,
    );
    expect(root().getAttribute('data-size')).toBe('lg');
    expect(item('lock').getAttribute('data-color')).toBe('danger');
  });

  it('the tone of nodeConfig renders data-color and wins over the prop', () => {
    render(
      themed(example({ color: 'default', nodeConfig: (node) => (node.key === 'lock' ? { tone: 'danger' } : {}) })),
    );
    expect(item('lock').getAttribute('data-color')).toBe('danger');
    expect(item('src').getAttribute('data-color')).toBe('default');
  });

  it('an undeclared tone renders nothing and logs once', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const view = render(
      themed(example({ color: null, nodeConfig: (node) => (node.key === 'lock' ? { tone: 'nope' } : {}) })),
    );
    view.rerender(
      themed(example({ color: null, size: 'lg', nodeConfig: (node) => (node.key === 'lock' ? { tone: 'nope' } : {}) })),
    );
    expect(item('lock').hasAttribute('data-color')).toBe(false);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('renders no theme attribute without the ThemeProvider', () => {
    render(example());
    expect(root().hasAttribute('data-size')).toBe(false);
    expect(item('src').hasAttribute('data-color')).toBe(false);
  });
});
