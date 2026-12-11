// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { LEVELS, setAt, withLevels } from '../../internal/tests/config-levels';
import { provideTreeConfig, type TreeConfig, type TreeNode, type TreeNodeConfig } from '../index';
import { item, mountView, treeFixture } from './fixtures';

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

  it('lets the item disabled prop win over nodeConfig', () => {
    const { Host } = treeFixture({ nodeConfig: () => ({ disabled: false }) });
    render(Host);
    expect(item('lock').hasAttribute('data-disabled')).toBe(true);
  });
});
