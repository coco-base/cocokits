// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DialogRestoreFocus } from '../index';
import { Dialog } from '../index';
import { closed, nextFrame, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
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
    render(
      <>
        <button id="other">other</button>
        <Dialog.Root restoreFocus={restoreFocus}>
          <Dialog.Trigger>Rename</Dialog.Trigger>
          <Dialog.Content aria-label="Rename project">
            <Dialog.Close>Cancel</Dialog.Close>
          </Dialog.Content>
        </Dialog.Root>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }));
    await screen.findByRole('dialog');
    const focused = vi.fn();
    document.addEventListener('focusin', focused);
    goToPageAround();
    await userEvent.keyboard('{Escape}');
    await closed();
    await nextFrame();
    await nextFrame();
    document.removeEventListener('focusin', focused);
    expect(focused).not.toHaveBeenCalled();
  });
});
