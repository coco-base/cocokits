// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from '../../menu';
import { TooltipContent, TooltipRoot, TooltipTrigger } from '../../tooltip';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '../index';
import { mountView, settle, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type OpenChange = (open: boolean) => void;

const inner = (onOpen: OpenChange): VNode =>
  h(PopoverRoot, { defaultOpen: true, 'onUpdate:open': onOpen }, () => [
    h(PopoverTrigger, null, () => 'More'),
    h(PopoverContent, { 'aria-label': 'Inner' }, () => h('button', 'inside')),
  ]);

describe('an inner Popover that is open from the start', () => {
  it('keeps the focus and stays open in a Popover', async () => {
    const onInner = vi.fn<OpenChange>();
    const onOuter = vi.fn<OpenChange>();
    const onOpenAutoFocus = vi.fn();
    mountView(() =>
      h(PopoverRoot, { defaultOpen: true, 'onUpdate:open': onOuter }, () => [
        h(PopoverTrigger, null, () => 'Share'),
        h(PopoverContent, { 'aria-label': 'Outer', onOpenAutoFocus }, () => [h('button', 'first'), inner(onInner)]),
      ]),
    );
    await settle();
    await settle();
    expect(screen.getByText('inside')).toBe(document.activeElement);
    expect(onInner).not.toHaveBeenCalled();
    expect(onOuter).not.toHaveBeenCalled();
    expect(onOpenAutoFocus).not.toHaveBeenCalled();
  });

  it('keeps the focus and stays open in a Menu', async () => {
    const onInner = vi.fn<OpenChange>();
    const onOuter = vi.fn<OpenChange>();
    mountView(() =>
      h(MenuRoot, { defaultOpen: true, 'onUpdate:open': onOuter }, () => [
        h(MenuTrigger, null, () => 'Actions'),
        h(MenuContent, null, () => [h(MenuItem, null, () => 'first'), inner(onInner)]),
      ]),
    );
    await settle();
    await settle();
    expect(screen.getByText('inside')).toBe(document.activeElement);
    expect(onInner).not.toHaveBeenCalled();
    expect(onOuter).not.toHaveBeenCalled();
  });
});

it('moves the focus into a Popover with an open Tooltip in it', async () => {
  mountView(() =>
    h(PopoverRoot, { defaultOpen: true }, () => [
      h(PopoverTrigger, null, () => 'Share'),
      h(PopoverContent, { 'aria-label': 'Outer' }, () => [
        h('button', 'first'),
        h(TooltipRoot, { defaultOpen: true }, () => [
          h(TooltipTrigger, null, () => 'Copy'),
          h(TooltipContent, null, () => 'Copy the link'),
        ]),
      ]),
    ]),
  );
  await settle();
  await settle();
  expect(screen.getByText('first')).toBe(document.activeElement);
});
