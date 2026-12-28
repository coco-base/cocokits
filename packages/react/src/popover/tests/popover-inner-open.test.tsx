// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Menu } from '../../menu';
import { Tooltip } from '../../tooltip';
import { Popover } from '../index';
import { nextFrame, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type OpenChange = (open: boolean) => void;

const settle = async (): Promise<void> => {
  for (let frame = 0; frame < 4; frame += 1) await nextFrame();
};

function Inner({ onOpenChange }: { readonly onOpenChange: OpenChange }): ReactElement {
  return (
    <Popover.Root defaultOpen onOpenChange={onOpenChange}>
      <Popover.Trigger>More</Popover.Trigger>
      <Popover.Content aria-label="Inner">
        <button>inside</button>
      </Popover.Content>
    </Popover.Root>
  );
}

describe('an inner Popover that is open from the start', () => {
  it('keeps the focus and stays open in a Popover', async () => {
    const onInner = vi.fn<OpenChange>();
    const onOuter = vi.fn<OpenChange>();
    const onOpenAutoFocus = vi.fn();
    render(
      <Popover.Root defaultOpen onOpenChange={onOuter}>
        <Popover.Trigger>Share</Popover.Trigger>
        <Popover.Content aria-label="Outer" onOpenAutoFocus={onOpenAutoFocus}>
          <button>first</button>
          <Inner onOpenChange={onInner} />
        </Popover.Content>
      </Popover.Root>,
    );
    await settle();
    expect(screen.getByText('inside')).toBe(document.activeElement);
    expect(onInner).not.toHaveBeenCalled();
    expect(onOuter).not.toHaveBeenCalled();
    expect(onOpenAutoFocus).not.toHaveBeenCalled();
  });

  it('keeps the focus and stays open in a Menu', async () => {
    const onInner = vi.fn<OpenChange>();
    const onOuter = vi.fn<OpenChange>();
    render(
      <Menu.Root defaultOpen onOpenChange={onOuter}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item>first</Menu.Item>
          <Inner onOpenChange={onInner} />
        </Menu.Content>
      </Menu.Root>,
    );
    await settle();
    expect(screen.getByText('inside')).toBe(document.activeElement);
    expect(onInner).not.toHaveBeenCalled();
    expect(onOuter).not.toHaveBeenCalled();
  });
});

it('moves the focus into a Popover with an open Tooltip in it', async () => {
  render(
    <Popover.Root defaultOpen>
      <Popover.Trigger>Share</Popover.Trigger>
      <Popover.Content aria-label="Outer">
        <button>first</button>
        <Tooltip.Root defaultOpen>
          <Tooltip.Trigger>Copy</Tooltip.Trigger>
          <Tooltip.Content>Copy the link</Tooltip.Content>
        </Tooltip.Root>
      </Popover.Content>
    </Popover.Root>,
  );
  await settle();
  expect(screen.getByText('first')).toBe(document.activeElement);
});
