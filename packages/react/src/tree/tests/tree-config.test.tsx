// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Tree, TreeConfigProvider, type TreeConfig, type TreeNode, type TreeNodeConfig } from '../index';
import { Example, files, getChildren, getKey, item } from './fixtures';

afterEach(cleanup);

/** A config that marks one key: disabled, with a description naming its level. */
const marking =
  (key: string, level: string) =>
  (node: TreeNode): TreeNodeConfig =>
    node.key === key ? { disabled: true, description: level } : {};

describe('Tree nodeConfig, from each level', () => {
  const rows: readonly {
    readonly name: string;
    readonly app?: TreeConfig;
    readonly outer?: TreeConfig;
    readonly nearest?: TreeConfig;
    readonly instance?: TreeConfig['nodeConfig'];
    readonly marked: string | null;
  }[] = [
    { name: 'none', marked: null },
    { name: 'the app-wide key', app: { nodeConfig: marking('docs', 'app') }, marked: 'app' },
    {
      name: 'a provider over the app-wide key',
      app: { nodeConfig: marking('docs', 'app') },
      nearest: { nodeConfig: marking('docs', 'nearest') },
      marked: 'nearest',
    },
    {
      name: 'the nearest provider over the outer one',
      outer: { nodeConfig: marking('docs', 'outer') },
      nearest: { nodeConfig: marking('docs', 'nearest') },
      marked: 'nearest',
    },
    {
      name: 'the instance over every provider',
      app: { nodeConfig: marking('docs', 'app') },
      nearest: { nodeConfig: marking('docs', 'nearest') },
      instance: marking('docs', 'instance'),
      marked: 'instance',
    },
  ];

  it.each(rows)('reads $name', ({ app, outer, nearest, instance, marked }) => {
    render(
      <ConfigProvider tree={app}>
        <TreeConfigProvider {...outer}>
          <TreeConfigProvider {...nearest}>
            <Example {...(instance ? { nodeConfig: instance } : {})} />
          </TreeConfigProvider>
        </TreeConfigProvider>
      </ConfigProvider>,
    );
    expect(item('docs').getAttribute('aria-description')).toBe(marked);
    expect(item('docs').hasAttribute('data-disabled')).toBe(marked !== null);
    expect(item('zeta').hasAttribute('aria-description')).toBe(false);
  });

  it('lets the own disabled of an item win over nodeConfig, both ways', () => {
    render(<Example nodeConfig={(node) => ({ disabled: node.key === 'locked' || node.key === 'zeta' })} />);
    expect(item('locked').hasAttribute('data-disabled')).toBe(true);
    expect(item('zeta').hasAttribute('data-disabled')).toBe(true);
  });

  it('lets the own aria-description of an item win over nodeConfig', () => {
    render(
      <Tree.Root
        aria-label="Files"
        items={files}
        getKey={getKey}
        getChildren={getChildren}
        nodeConfig={() => ({ description: 'config' })}
      >
        {(nodes) =>
          nodes.map((node) => (
            <Tree.Item
              key={node.key}
              node={node}
              data-testid={node.key}
              aria-description={node.key === 'docs' ? 'own' : undefined}
            />
          ))
        }
      </Tree.Root>,
    );
    expect(item('docs').getAttribute('aria-description')).toBe('own');
    expect(item('src').getAttribute('aria-description')).toBe('config');
  });

  it('hands the node to nodeConfig', () => {
    const nodeConfig = vi.fn(() => ({}));
    render(<Example nodeConfig={nodeConfig} />);
    expect(nodeConfig).toHaveBeenCalledWith(expect.objectContaining({ key: 'docs', level: 1, hasChildren: true }));
  });
});

describe('Tree tab stop, from a new nodeConfig', () => {
  const locking =
    (key: string | null) =>
    (node: TreeNode): TreeNodeConfig => ({ disabled: node.key === key });
  const tabStops = (): (string | undefined)[] =>
    [...document.querySelectorAll<HTMLElement>('[tabindex="0"]')].map((element) => element.dataset.testid);

  it.each([
    { name: 'the first node', key: 'src', value: [], focus: null },
    { name: 'the selected node, with no active node', key: 'docs', value: ['docs'], focus: null },
    { name: 'the active node', key: 'zeta', value: [], focus: 'zeta' },
  ])('returns to $name once it is unlocked', ({ key, value, focus }) => {
    const tree = (locked: string | null) => (
      <Example selectionMode="single" defaultValue={value} nodeConfig={locking(locked)} />
    );
    const { rerender } = render(tree(null));
    if (focus !== null) {
      act(() => {
        item(focus).focus();
      });
    }
    rerender(tree(key));
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()).not.toContain(key);
    rerender(tree(null));
    expect(tabStops()).toEqual([key]);
  });
});

describe('Tree name warning', () => {
  it.each([
    ['no name', {}, 1],
    ['an aria-label', { 'aria-label': 'Files' }, 0],
    ['an aria-labelledby', { 'aria-labelledby': 'heading' }, 0],
  ] as const)('warns %s %i times', (_name, attributes, count) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const frame = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    render(
      <>
        <h2 id="heading">Files</h2>
        <Example aria-label={undefined} {...attributes} />
      </>,
    );
    expect(warn).toHaveBeenCalledTimes(count);
    if (count > 0) expect(warn.mock.calls[0]?.[0]).toContain('CocoKits: a Tree has no accessible name');
    frame.mockRestore();
  });
});
