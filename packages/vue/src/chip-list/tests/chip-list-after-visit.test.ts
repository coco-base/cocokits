// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, ref } from 'vue';
import { ChipList } from '../index';
import { blurToPage, settle } from '../../internal/tests/lose-focus';
import { mountView } from '../../internal/tests/mount-helpers';
import { stubOverlayBrowser } from '../../internal/tests/stub-overlay-browser';
import { left, mountVisit, removeOf } from './focus-visit-host';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const toAfter = (): void => {
  screen.getByText('after').focus();
};
const leaves = [
  {
    leave: 'a press on the page, then the focus on another element',
    run: () => {
      blurToPage();
      toAfter();
    },
  },
  { leave: 'the focus on another element', run: toAfter },
  { leave: 'a press on the page', run: blurToPage },
];

describe('the user has left the Chip list', () => {
  it.each(leaves)('$leave: the app removes the chip, and the focus is left alone', async ({ run }) => {
    const host = await mountVisit([{ text: 'a' }, { text: 'b' }]);
    removeOf('b').focus();
    run();
    await settle();
    const active = document.activeElement;
    expect(host.state()).toEqual(left);
    host.setChips([{ text: 'a' }]);
    await settle();
    expect(document.activeElement).toBe(active);
    expect(host.state()).toEqual(left);
  });

  it.each(leaves)('$leave: the list turns read-only, and the focus is left alone', async ({ run }) => {
    const isReadonly = ref(false);
    const [onFocus, onBlur] = [vi.fn(), vi.fn()];
    mountView(() => [
      h(ChipList, { 'aria-label': 'Tags', modelValue: ['a', 'b'], readonly: isReadonly.value, onFocus, onBlur }),
      h('button', { type: 'button' }, 'after'),
    ]);
    await settle();
    removeOf('b').focus();
    run();
    await settle();
    const active = document.activeElement;
    onFocus.mockClear();
    isReadonly.value = true;
    await settle();
    expect(document.activeElement).toBe(active);
    expect(onFocus).not.toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
