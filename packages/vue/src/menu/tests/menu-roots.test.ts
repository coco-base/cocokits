// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/vue';
import { h, ref, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';
import { MenuContent, MenuItem, MenuRoot, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger } from '../index';
import { settle, stubOverlayBrowser, view } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const removable = {
  item: (): VNode => h(MenuItem, { key: 'edit' }, () => 'Edit'),
  'sub-trigger': (): VNode =>
    h(MenuSub, { key: 'edit' }, () => [
      h(MenuSubTrigger, null, () => 'Edit'),
      h(MenuSubContent, null, () => h(MenuItem, null, () => 'Email')),
    ]),
};

describe.each(PLACES)('a focused part removed from an open menu, in $modes', ({ modes }) => {
  it.each(['item', 'sub-trigger'] as const)('%s: the focus goes to the menu, and its keys work', async (part) => {
    const container = containerIn(modes);
    const place = container.getRootNode() as Place;
    const shown = ref(true);
    render(
      view(() =>
        h(MenuRoot, null, () => [
          h(MenuTrigger, null, () => 'Open'),
          h(MenuContent, null, () => [
            ...(shown.value ? [removable[part]()] : []),
            h(MenuItem, { key: 'other' }, () => 'Other'),
            h(MenuItem, { key: 'last' }, () => 'Last'),
          ]),
        ]),
      ),
      { container },
    );
    await fireEvent.click(findIn(place, 'button', 'Open'));
    await settle();
    expect(place.activeElement).toBe(findIn(place, '[role=menuitem]', 'Edit'));
    shown.value = false;
    await settle();
    expect(place.activeElement).toBe(findIn(place, '[role=menu]'));
    await fireEvent.keyDown(findIn(place, '[role=menu]'), { key: 'ArrowDown' });
    await settle();
    expect(place.activeElement).toBe(findIn(place, '[role=menuitem]', 'Last'));
  });
});
