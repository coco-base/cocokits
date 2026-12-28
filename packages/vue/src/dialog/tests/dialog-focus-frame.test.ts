// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DialogRestoreFocus } from '../index';
import { dialog, dialogView, mountView, open, settle, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, 'fullscreenElement');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

/** From now on this document is in a frame and the user is in the page around it. */
function goToPageAround(): void {
  const page = { document: { hasFocus: () => true, activeElement: null } };
  vi.stubGlobal('parent', Object.assign(page, { parent: page }));
  vi.spyOn(document, 'hasFocus').mockReturnValue(false);
}

describe('A dialog in a frame that closes while the user is in the page around it', () => {
  it.each<[string, DialogRestoreFocus]>([
    ['the opener', true],
    ['a selector', '#other'],
  ])('leaves the focus there, with a return to %s', async (_name, restoreFocus) => {
    const view = dialogView({ rootProps: { restoreFocus } });
    mountView(() => [h('button', { id: 'other' }, 'other'), ...view()]);
    await open();
    const focused = vi.fn();
    document.addEventListener('focusin', focused);
    goToPageAround();
    await userEvent.keyboard('{Escape}');
    await settle();
    document.removeEventListener('focusin', focused);
    expect(dialog()).toBeNull();
    expect(focused).not.toHaveBeenCalled();
  });
});
