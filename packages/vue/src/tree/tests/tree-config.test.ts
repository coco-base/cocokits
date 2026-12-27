// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { LEVELS, setAt, withLevels } from '../../internal/tests/config-levels';
import { provideTreeConfig, TreeItem, TreeRoot, type TreeConfig, type TreeNode, type TreeNodeConfig } from '../index';
import {
  files,
  getChildren,
  getKey,
  item,
  mountView,
  treeFixture,
  type FileNode,
  type TreeFixtureState,
} from './fixtures';

afterEach(cleanup);

const mark = (key: string): ((node: TreeNode) => TreeNodeConfig) => {
  return (node) => (node.key === key ? { disabled: true, description: `marked ${key}` } : {});
};

describe('Tree config levels', () => {
  const values = {
    app: { nodeConfig: mark('src') },
    provider: { nodeConfig: mark('docs') },
    instance: { nodeConfig: mark('later') },
  };
  const expected = { default: [], 'app-wide': ['src'], 'per-component': ['docs'], instance: ['later'] } as const;

  it.each(LEVELS)('reads the nodeConfig of the %s level', (level) => {
    const set = setAt(level, values);
    const { Host } = treeFixture({ nodeConfig: set.instance?.nodeConfig });
    mountView(
      withLevels<TreeConfig>({
        componentKey: 'tree',
        provide: provideTreeConfig,
        app: set.app,
        provider: set.provider,
        content: () => h(Host),
      }),
    );
    const described = ['src', 'docs', 'later'].filter((key) => item(key).hasAttribute('aria-description'));
    expect(described).toEqual(expected[level]);
    for (const key of described) {
      expect(item(key).getAttribute('aria-description')).toBe(`marked ${key}`);
      expect(item(key).hasAttribute('data-disabled')).toBe(true);
    }
  });
});

describe('Tree nodeConfig', () => {
  it('renders the description as aria-description', () => {
    const { Host } = treeFixture({ nodeConfig: mark('docs') });
    render(Host);
    expect(item('docs').getAttribute('aria-description')).toBe('marked docs');
    expect(item('src').hasAttribute('aria-description')).toBe(false);
  });

  it('lets the own aria-description of an item win over nodeConfig', () => {
    mountView(() =>
      h(
        TreeRoot<FileNode>,
        { 'aria-label': 'Files', items: files, getKey, getChildren, nodeConfig: () => ({ description: 'config' }) },
        {
          default: ({ nodes }: { nodes: readonly TreeNode<FileNode>[] }) =>
            nodes.map((node) =>
              h(TreeItem, { key: node.key, node, 'aria-description': node.key === 'docs' ? 'own' : undefined }),
            ),
        },
      ),
    );
    expect(item('docs').getAttribute('aria-description')).toBe('own');
    expect(item('src').getAttribute('aria-description')).toBe('config');
  });

  it('lets the item disabled prop win over nodeConfig', () => {
    const { Host } = treeFixture({ nodeConfig: () => ({ disabled: false }) });
    render(Host);
    expect(item('lock').hasAttribute('data-disabled')).toBe(true);
  });
});

describe('Tree tab stop with a nodeConfig that reads a ref', () => {
  const tabStops = (): Element[] => [...document.querySelectorAll('[role="treeitem"][tabindex="0"]')];

  it.each<{ name: string; key: string; whileLocked: string; setUp: (state: TreeFixtureState) => void }>([
    { name: 'the first node', key: 'src', whileLocked: 'docs', setUp: () => undefined },
    {
      name: 'the selected node, with no active node',
      key: 'docs',
      whileLocked: 'src',
      setUp: (state) => {
        state.mode = 'single';
        state.value = ['docs'];
      },
    },
    {
      name: 'the active node',
      key: 'docs',
      whileLocked: 'src',
      setUp: () => {
        item('docs').focus();
      },
    },
  ])('gives the tab stop back to $name once unlocked', async ({ key, whileLocked, setUp }) => {
    const locked = ref<string | undefined>(undefined);
    const { Host, state } = treeFixture({ nodeConfig: (node) => ({ disabled: node.key === locked.value }) });
    render(Host);
    setUp(state);
    await nextTick();
    expect(tabStops()).toEqual([item(key)]);

    locked.value = key;
    await nextTick();
    expect(tabStops()).toEqual([item(whileLocked)]);

    locked.value = undefined;
    await nextTick();
    expect(tabStops()).toEqual([item(key)]);
  });
});
