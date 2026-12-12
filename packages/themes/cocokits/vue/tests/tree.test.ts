// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/vue';
import { h, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  TreeItemCheckbox as BaseTreeItemCheckbox,
  TreeItemIndicator as BaseTreeItemIndicator,
} from '@cocokits/vue/tree';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeRoot, type TreeNode } from '../src/index';
import { themed } from './helpers';

interface Entry {
  readonly id: string;
  readonly children?: readonly Entry[];
}

const entries: readonly Entry[] = [{ id: 'src', children: [{ id: 'app' }] }, { id: 'lock' }];
const getKey = (entry: Entry): string => entry.id;
const getChildren = (entry: Entry): readonly Entry[] | undefined => entry.children;

const example = (props: Record<string, unknown> = {}, itemProps: Record<string, unknown> = {}): VNode =>
  h(
    TreeRoot as Component,
    { 'aria-label': 'Files', items: entries, getKey, getChildren, defaultExpandedKeys: ['src'], ...props },
    {
      default: ({ nodes }: { nodes: readonly TreeNode<Entry>[] }) =>
        nodes.map((node) =>
          h(TreeItem as Component, { key: node.key, node, ...itemProps }, () => [
            h(TreeItemIndicator),
            h(TreeItemCheckbox),
            node.item.id,
          ]),
        ),
    },
  );

const options = cocokitsThemeConfig.components.tree;
const root = (container: Element): Element => {
  const element = container.querySelector('.cck-tree');
  if (!element) throw new Error('no .cck-tree');
  return element;
};
const item = (container: Element, text: string): Element => {
  const found = [...container.querySelectorAll('.cck-tree__item')].find((el) => el.textContent.includes(text));
  if (!found) throw new Error(`no item ${text}`);
  return found;
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('theme tree', () => {
  it('shares the base indicator', () => {
    expect(TreeItemIndicator).toBe(BaseTreeItemIndicator);
    expect(TreeItemCheckbox).toBe(BaseTreeItemCheckbox);
  });

  it('binds propagateSelect and bubbleSelect to the base root', async () => {
    const { container } = render(
      themed(() => example({ selectionMode: 'multiple', propagateSelect: true, bubbleSelect: true })),
    );
    const checkbox = item(container, 'src').querySelector('.cck-tree__item-checkbox');
    if (!checkbox) throw new Error('no checkbox');
    await fireEvent.click(checkbox);
    expect(item(container, 'src').getAttribute('aria-checked')).toBe('true');
    expect(item(container, 'app').getAttribute('aria-checked')).toBe('true');
  });

  it('leaves the cascade off by default', () => {
    const { container } = render(themed(() => example({ selectionMode: 'multiple', defaultValue: ['app'] })));
    expect(item(container, 'src').getAttribute('aria-checked')).toBeNull();
  });

  it('renders the config defaults', () => {
    const { container } = render(themed(() => example()));
    expect(root(container).getAttribute('data-size')).toBe(options.size.default);
    expect(item(container, 'src').getAttribute('data-color')).toBe(options.color.default);
  });

  it.each(options.size.values)('the size prop renders data-size %s', (value) => {
    const { container } = render(themed(() => example({ size: value })));
    expect(root(container).getAttribute('data-size')).toBe(value);
  });

  it.each(options.color.values)('the color prop renders data-color %s', (value) => {
    const { container } = render(themed(() => example({}, { color: value })));
    expect(item(container, 'src').getAttribute('data-color')).toBe(value);
  });

  it('null removes the attribute', () => {
    const { container } = render(themed(() => example({ size: null }, { color: null })));
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(item(container, 'src').hasAttribute('data-color')).toBe(false);
  });

  it('the provider override wins over the default', () => {
    const { container } = render(themed(() => example(), { tree: { size: 'lg', color: 'danger' } }));
    expect(root(container).getAttribute('data-size')).toBe('lg');
    expect(item(container, 'lock').getAttribute('data-color')).toBe('danger');
  });

  it('the tone of nodeConfig renders data-color and wins over the prop', () => {
    const nodeConfig = (node: TreeNode<Entry>): { tone?: string } => (node.key === 'lock' ? { tone: 'danger' } : {});
    const { container } = render(themed(() => example({ nodeConfig }, { color: 'default' })));
    expect(item(container, 'lock').getAttribute('data-color')).toBe('danger');
    expect(item(container, 'src').getAttribute('data-color')).toBe('default');
  });

  it('an undeclared tone renders nothing and logs once', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const nodeConfig = (node: TreeNode<Entry>): { tone?: string } => (node.key === 'lock' ? { tone: 'nope' } : {});
    const { container } = render(themed(() => example({ nodeConfig }, { color: null })));
    expect(item(container, 'lock').hasAttribute('data-color')).toBe(false);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('keeps the default expanded keys and emits the models', async () => {
    const onValue = vi.fn();
    const onExpanded = vi.fn();
    const { container } = render(
      themed(() =>
        example({
          selectionMode: 'single',
          'onUpdate:modelValue': onValue,
          'onUpdate:expandedKeys': onExpanded,
        }),
      ),
    );
    expect(item(container, 'app')).toBeTruthy();
    await fireEvent.click(item(container, 'lock'));
    expect(onValue).toHaveBeenCalledWith(['lock']);
    const indicator = item(container, 'src').querySelector('.cck-tree__item-indicator');
    if (!indicator) throw new Error('no indicator');
    await fireEvent.click(indicator);
    expect(onExpanded).toHaveBeenCalledWith([]);
    expect(container.querySelector('.cck-tree__item[data-expanded]')).toBeNull();
  });
});
