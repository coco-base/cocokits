// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Example, item, keys, selectedKeys } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Bound({ onChange }: { readonly onChange: (keys: readonly string[]) => void }): ReactElement {
  const [value, setValue] = useState<readonly string[]>(['zeta']);
  const [open, setOpen] = useState<readonly string[]>(['docs']);
  return (
    <>
      <button
        onClick={() => {
          setValue(['docs']);
          setOpen([]);
        }}
      >
        write
      </button>
      <Example
        selectionMode="multiple"
        value={value}
        expandedKeys={open}
        onValueChange={(next) => {
          onChange(next);
          setValue(next);
        }}
        onExpandedKeysChange={(next) => {
          setOpen(next);
        }}
      />
    </>
  );
}

describe('Tree events and binding', () => {
  it('fires one value event and one expanded event per user change, value first, with the reason', async () => {
    const user = userEvent.setup();
    const order: string[] = [];
    const onValueChange = vi.fn<(keys: readonly string[]) => void>(() => {
      order.push('value');
    });
    const onExpandedKeysChange = vi.fn<(keys: readonly string[]) => void>(() => {
      order.push('expanded');
    });
    render(
      <Example selectionMode="single" onValueChange={onValueChange} onExpandedKeysChange={onExpandedKeysChange} />,
    );
    await user.click(item('src'));
    expect(order).toEqual(['value', 'expanded']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]).toEqual([['src'], expect.objectContaining({ reason: 'user' })]);
    expect(onExpandedKeysChange.mock.calls[0]).toEqual([['src'], expect.objectContaining({ reason: 'user' })]);
    const details = (onValueChange.mock.calls[0] as unknown as [unknown, { event: Event | null }])[1];
    expect(details.event).toBeInstanceOf(Event);
    await user.click(item('src'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onExpandedKeysChange).toHaveBeenCalledTimes(2);
    expect(onExpandedKeysChange.mock.calls[1]?.[0]).toEqual([]);
  });

  it('adds a key at the end in multiple mode and removes it again', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example selectionMode="multiple" defaultValue={['zeta']} onValueChange={onValueChange} />);
    await user.click(item('docs'));
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(['zeta', 'docs']);
    await user.click(item('zeta'));
    expect(onValueChange.mock.calls[1]?.[0]).toEqual(['zeta', 'docs'].filter((key) => key !== 'zeta'));
  });

  it('renders the start values on the first render', () => {
    render(<Example selectionMode="single" defaultValue={['index']} defaultExpandedKeys={['src']} />);
    expect(selectedKeys()).toEqual(['index']);
    expect(keys()).toContain('app');
  });

  it('follows a write of the parent without any change event', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { getByText } = render(<Bound onChange={onChange} />);
    expect(selectedKeys()).toEqual(['zeta']);
    expect(keys()).toContain('readme');
    await user.click(getByText('write'));
    expect(selectedKeys()).toEqual(['docs']);
    expect(keys()).not.toContain('readme');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the old selection of a controlled tree whose parent does not update it', async () => {
    const user = userEvent.setup();
    render(<Example selectionMode="single" value={['zeta']} onValueChange={() => undefined} />);
    await user.click(item('docs'));
    expect(selectedKeys()).toEqual(['zeta']);
  });
});
