// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tree } from '../index';
import { Example, checkbox, item } from './fixtures';

afterEach(cleanup);

const setup = (props: Parameters<typeof Example>[0], onValueChange = vi.fn()) => {
  render(
    <Example
      checkbox
      selectionMode="multiple"
      defaultExpandedKeys={['src', 'app']}
      {...props}
      onValueChange={onValueChange}
    />,
  );
  return { onValueChange, user: userEvent.setup() };
};

describe('Tree.ItemCheckbox', () => {
  it('is hidden unless the mode is multiple, and is aria-hidden', () => {
    render(<Example checkbox selectionMode="single" />);
    expect(checkbox('docs').hasAttribute('hidden')).toBe(true);
    cleanup();
    render(<Example checkbox selectionMode="multiple" />);
    expect(checkbox('docs').hasAttribute('hidden')).toBe(false);
    expect(checkbox('docs').getAttribute('aria-hidden')).toBe('true');
  });

  it('selects the node alone without a cascade, never opens it, and keeps aria-selected', async () => {
    const { onValueChange, user } = setup({});
    await user.click(checkbox('docs'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(item('docs').getAttribute('aria-selected')).toBe('true');
    expect(item('docs').hasAttribute('aria-checked')).toBe(false);
  });

  it('propagates to the descendants with one value event and sets aria-checked', async () => {
    const { onValueChange, user } = setup({ propagateSelect: true });
    await user.click(checkbox('app'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(expect.arrayContaining(['app', 'main', 'util']));
    expect(item('main').getAttribute('aria-checked')).toBe('true');
    expect(item('main').hasAttribute('aria-selected')).toBe(false);
    expect(checkbox('main').hasAttribute('data-selected')).toBe(true);
    await user.click(checkbox('app'));
    expect(onValueChange.mock.calls[1]?.[0]).toEqual([]);
  });

  it('bubbles to the ancestors and marks a partly selected parent indeterminate', async () => {
    const { onValueChange, user } = setup({ bubbleSelect: true });
    await user.click(checkbox('main'));
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(['main']);
    expect(item('app').getAttribute('aria-checked')).toBe('mixed');
    expect(item('app').hasAttribute('data-indeterminate')).toBe(true);
    expect(checkbox('app').hasAttribute('data-indeterminate')).toBe(true);
    await user.click(checkbox('util'));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(onValueChange.mock.calls[1]?.[0]).toEqual(expect.arrayContaining(['main', 'util', 'app']));
    expect(item('app').getAttribute('aria-checked')).toBe('true');
    expect(item('app').hasAttribute('data-indeterminate')).toBe(false);
  });

  it('cascades through a closed folder and a disabled file', async () => {
    const { onValueChange, user } = setup({ propagateSelect: true, defaultExpandedKeys: [] });
    await user.click(checkbox('src'));
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(expect.arrayContaining(['src', 'app', 'main', 'util', 'index']));
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
  });

  it('draws no default icon in an indeterminate node, also while it stays selected', async () => {
    const { user } = setup({ propagateSelect: true });
    await user.click(checkbox('app'));
    expect(checkbox('app').querySelector('svg')).not.toBeNull();
    await user.click(checkbox('main'));
    expect(checkbox('app').hasAttribute('data-selected')).toBe(true);
    expect(checkbox('app').hasAttribute('data-indeterminate')).toBe(true);
    expect(checkbox('app').querySelector('svg')).toBeNull();
    expect(checkbox('util').querySelector('svg')).not.toBeNull();
  });

  it('draws the check icon only in a selected node and a consumer value cannot replace the state', () => {
    render(
      <Tree.Root<{ id: string; children?: { id: string }[] }>
        aria-label="t"
        selectionMode="multiple"
        defaultValue={['a']}
        items={[{ id: 'a' }, { id: 'b' }]}
        getKey={(x) => x.id}
        getChildren={() => undefined}
      >
        {(nodes) =>
          nodes.map((node) => (
            <Tree.Item key={node.key} node={node}>
              <Tree.ItemCheckbox data-testid={`c-${node.key}`} aria-hidden="false" data-selected="x" />
            </Tree.Item>
          ))
        }
      </Tree.Root>,
    );
    expect(screen.getByTestId('c-a').querySelector('svg')).not.toBeNull();
    expect(screen.getByTestId('c-b').querySelector('svg')).toBeNull();
    expect(screen.getByTestId('c-a').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByTestId('c-b').hasAttribute('data-selected')).toBe(false);
  });
});
