// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';
import { Menu } from '../index';
import { stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const removable = {
  item: <Menu.Item>Edit</Menu.Item>,
  'sub-trigger': (
    <Menu.Sub>
      <Menu.SubTrigger>Edit</Menu.SubTrigger>
      <Menu.SubContent>
        <Menu.Item>Email</Menu.Item>
      </Menu.SubContent>
    </Menu.Sub>
  ),
};

function Example({ first }: { readonly first: ReactElement | null }): ReactElement {
  return (
    <Menu.Root>
      <Menu.Trigger>Open</Menu.Trigger>
      <Menu.Content>
        {first}
        <Menu.Item>Other</Menu.Item>
        <Menu.Item>Last</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

describe.each(PLACES)('a focused part removed from an open menu, in $modes', ({ modes }) => {
  it.each(['item', 'sub-trigger'] as const)('%s: the focus goes to the menu, and its keys work', async (part) => {
    const container = containerIn(modes);
    const place = container.getRootNode() as Place;
    const { rerender } = render(<Example first={removable[part]} />, { container });
    fireEvent.click(findIn(place, 'button', 'Open'));
    await waitFor(() => {
      expect(place.activeElement).toBe(findIn(place, '[role=menuitem]', 'Edit'));
    });
    rerender(<Example first={null} />);
    await waitFor(() => {
      expect(place.activeElement).toBe(findIn(place, '[role=menu]'));
    });
    act(() => {
      fireEvent.keyDown(findIn(place, '[role=menu]'), { key: 'ArrowDown' });
    });
    expect(place.activeElement).toBe(findIn(place, '[role=menuitem]', 'Last'));
  });
});
