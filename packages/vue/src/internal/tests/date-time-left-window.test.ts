// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dateTimeControls } from './date-time-controls';
import { mountControl, outside, settle, type Host, type Lock } from './date-time-host';
import { loseFocusUnheard } from './lose-focus';
import { stubOverlayBrowser } from './stub-overlay-browser';

beforeEach(() => {
  stubOverlayBrowser();
  // A Date picker field has no name of its own in these tests.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const LOCKS: readonly Lock[] = ['disabled', 'field', 'fieldset'];

/** Focuses a segment, then the window loses the focus: the segment reports its blur and stays the active element. */
async function leaveWindow(host: Host): Promise<void> {
  host.segment().focus();
  host.segment().dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: null }));
  await settle();
  expect(document.activeElement).toBe(host.segment());
  expect(host.report()).toEqual([1, 0, false, true]);
}

describe.each(dateTimeControls)('a $name in a window that has lost the focus', (control) => {
  it.each(LOCKS)(
    'ends its visit once when a lock (%s) disabled it, no event told it, and it is enabled again',
    async (lock) => {
      const host = await mountControl(control);
      await leaveWindow(host);
      await host.lock(lock);
      loseFocusUnheard();
      await settle();
      expect(host.root().hasAttribute('data-focused')).toBe(false);
      await host.unlock();
      expect(host.report()).toEqual([1, 1, true, false]);

      host.segment().focus();
      await settle();
      expect(host.report()).toEqual([2, 1, true, true]);
      outside().focus();
      await settle();
      expect(host.report()).toEqual([2, 2, true, false]);
    },
  );

  it('goes on with the visit when the segment kept the focus', async () => {
    const host = await mountControl(control);
    await leaveWindow(host);
    await host.lock('disabled');
    await host.unlock();
    expect(host.report()).toEqual([1, 0, false, true]);
    outside().focus();
    await settle();
    expect(host.report()).toEqual([1, 1, true, false]);
  });
});
