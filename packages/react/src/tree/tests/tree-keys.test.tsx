// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tree, type TreeItemProps } from '../index';
import { Example, files, getChildren, getKey, indicator, item, keys, selectedKeys, type FileItem } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const active = (): string | null => (document.activeElement as HTMLElement | null)?.dataset.testid ?? null;

describe('Tree keys', () => {
  const renderForms: readonly { readonly form: string; readonly render: TreeItemProps['render'] }[] = [
    { form: 'element', render: <div id="own" /> },
    { form: 'function', render: (props): ReactElement => <div {...props} id="own" /> },
  ];

  it.each(renderForms)('keeps the keys of an item with its own id, render as $form', async ({ render: own }) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Tree.Root<FileItem>
        aria-label="Files"
        selectionMode="multiple"
        items={files}
        getKey={getKey}
        getChildren={getChildren}
        onValueChange={onValueChange}
      >
        {(nodes) =>
          nodes.map((node) => (
            <Tree.Item
              key={node.key}
              node={node}
              data-testid={node.key}
              {...(node.key === 'docs' ? { render: own } : {})}
            >
              {node.item.name}
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault(); // keeps the click from the item, so only the keys are under test
                }}
              >
                act
              </button>
            </Tree.Item>
          ))
        }
      </Tree.Root>,
    );
    expect(item('docs').id).toBe('own');
    item('docs').focus();
    await user.keyboard(' ');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['docs'], expect.anything());
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('lazy');
    const button = item('docs').querySelector('button');
    button?.focus();
    await user.keyboard(' ');
    expect(document.activeElement).toBe(button);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('leaves the keys of a button inside an item to the button', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onClick = vi.fn();
    render(
      <Tree.Root<FileItem>
        aria-label="Files"
        selectionMode="multiple"
        items={files}
        getKey={getKey}
        getChildren={getChildren}
        onValueChange={onValueChange}
      >
        {(nodes) =>
          nodes.map((node) => (
            <Tree.Item key={node.key} node={node} data-testid={node.key}>
              {node.item.name}
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault(); // keeps the click from the item, so only the keys are under test
                  onClick(node.key);
                }}
              >
                act
              </button>
            </Tree.Item>
          ))
        }
      </Tree.Root>,
    );
    const button = item('docs').querySelector('button');
    button?.focus();
    await user.keyboard(' a');
    expect(document.activeElement).toBe(button);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onClick.mock.calls).toEqual([['docs']]);
  });

  it('walks the tree: Down, Right opens, Right enters, Left goes to the parent, Left closes, Home, End', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.tab(); // the first button, then the tab stop
    expect(active()).toBe('src');
    await user.keyboard('{ArrowRight}');
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe('src');
    await user.keyboard('{ArrowRight}');
    expect(active()).toBe('app');
    await user.keyboard('{ArrowLeft}');
    expect(active()).toBe('src');
    await user.keyboard('{ArrowLeft}');
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{End}');
    expect(active()).toBe('zeta');
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('zeta');
    await user.keyboard('{Home}');
    expect(active()).toBe('src');
    await user.keyboard('{ArrowUp}');
    expect(active()).toBe('src');
  });

  it('skips a disabled node with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<Example />);
    item('lazy').focus();
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('zeta');
    await user.keyboard('{ArrowUp}');
    expect(active()).toBe('lazy');
  });

  it('opens an expandable node with no children and renders no child', async () => {
    const user = userEvent.setup();
    const onExpandedKeysChange = vi.fn();
    render(<Example onExpandedKeysChange={onExpandedKeysChange} />);
    item('lazy').focus();
    await user.keyboard('{ArrowRight}');
    expect(item('lazy').getAttribute('aria-expanded')).toBe('true');
    expect(onExpandedKeysChange).toHaveBeenCalledTimes(1);
    expect(keys()).toEqual(['src', 'docs', 'lazy', 'locked', 'zeta']);
  });

  it('selects with Space in single mode and toggles in multiple mode, and never opens', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example selectionMode="single" />);
    item('docs').focus();
    await user.keyboard(' ');
    expect(selectedKeys()).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    rerender(<Example selectionMode="multiple" />);
    item('zeta').focus();
    await user.keyboard(' ');
    expect(selectedKeys()).toEqual(['docs', 'zeta']);
    await user.keyboard(' ');
    expect(selectedKeys()).toEqual(['docs']);
  });

  it('selects nothing in the none mode', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    item('zeta').focus();
    await user.keyboard(' ');
    await user.click(item('zeta'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('runs the click handler of the author and the same result on Enter', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Example selectionMode="single" onItemClick={onClick} />);
    item('docs').focus();
    await user.keyboard('{Enter}');
    expect(item('docs').getAttribute('aria-selected')).toBe('true');
    expect(item('docs').getAttribute('aria-expanded')).toBe('true');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('opens every enabled expandable sibling with the star key', async () => {
    const user = userEvent.setup();
    const onExpandedKeysChange = vi.fn();
    render(<Example onExpandedKeysChange={onExpandedKeysChange} />);
    item('src').focus();
    await user.keyboard('*');
    expect(onExpandedKeysChange).toHaveBeenCalledTimes(1);
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(item('docs').getAttribute('aria-expanded')).toBe('true');
    expect(item('lazy').getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe('src');
  });

  it('finds a node by two typed characters', async () => {
    const user = userEvent.setup();
    render(<Example />);
    item('src').focus();
    await user.keyboard('la');
    expect(active()).toBe('lazy');
  });

  it('finds a node by the textValue of its item instead of its text', async () => {
    const user = userEvent.setup();
    render(
      <Tree.Root<{ id: string; icon: string; name: string }>
        aria-label="Named"
        items={[
          { id: 'a', icon: '*', name: 'Alpha' },
          { id: 'b', icon: '*', name: 'Beta' },
        ]}
        getKey={(entry) => entry.id}
        getChildren={() => undefined}
      >
        {(nodes) =>
          nodes.map((node) => (
            <Tree.Item key={node.key} node={node} textValue={node.item.name} data-testid={node.key}>
              {node.item.icon} {node.item.name}
            </Tree.Item>
          ))
        }
      </Tree.Root>,
    );
    item('a').focus();
    await user.keyboard('be');
    expect(active()).toBe('b');
  });

  it('never focuses a disabled node from a key, and ignores clicks on it and on its indicator', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onExpandedKeysChange = vi.fn();
    render(
      <Example
        selectionMode="multiple"
        onValueChange={onValueChange}
        onExpandedKeysChange={onExpandedKeysChange}
        defaultExpandedKeys={[]}
      />,
    );
    item('docs').focus();
    await user.click(item('locked'));
    await user.click(indicator('locked'));
    expect(active()).toBe('docs');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onExpandedKeysChange).not.toHaveBeenCalled();
    expect(selectedKeys()).toEqual([]);
  });

  it('opens a folder on a click, selects through the item and not through the indicator', async () => {
    const user = userEvent.setup();
    render(<Example selectionMode="single" />);
    await user.click(indicator('src'));
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(selectedKeys()).toEqual([]);
    expect(keys()).toContain('app');
    await user.click(item('docs'));
    expect(selectedKeys()).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('true');
  });

  it('keeps one tab stop after a click and after an arrow key', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(item('docs'));
    expect(screen.getAllByRole('treeitem').filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(1);
    expect(item('docs').getAttribute('tabindex')).toBe('0');
    await user.keyboard('{ArrowDown}');
    expect(item('readme').getAttribute('tabindex')).toBe('0');
    expect(document.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  it('ignores a vetoed click', async () => {
    const user = userEvent.setup();
    render(
      <Example
        selectionMode="single"
        onItemClick={(event) => {
          event.preventDefault();
        }}
      />,
    );
    await user.click(item('docs'));
    expect(selectedKeys()).toEqual([]);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
  });
});
