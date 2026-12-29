// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rows, tree } from './disabled-control-rows';
import { loseFocusUnheard, settle } from './lose-focus';
import { mountView, pick } from './mount-helpers';
import { stubOverlayBrowser } from './stub-overlay-browser';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const marks = (): number => document.querySelectorAll('[data-focused]').length;

describe.each(rows.filter(({ showsFocus }) => showsFocus))(
  '$name, focused again by the blur handler of the app',
  (row) => {
    it('shows the focus when it is back before the focusout, and the visit ends once', async () => {
      const disabled = ref(false);
      const onBlur = vi.fn();
      mountView(() => tree(row.control, 'own prop', disabled.value, { onBlur }));
      await settle();
      const element = pick(screen.getByTestId('field'), row.target);
      element.focus();
      await settle();
      const shown = marks();
      expect(shown).toBeGreaterThan(0);
      disabled.value = true;
      await nextTick();
      loseFocusUnheard();
      element.dispatchEvent(new FocusEvent('blur', { composed: true }));
      // The app hears the blur of the element, and the browser lets it work before the `focusout`.
      disabled.value = false;
      await nextTick();
      element.focus();
      element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
      await settle();
      expect(document.activeElement).toBe(element);
      expect(marks()).toBe(shown);
      expect(onBlur).toHaveBeenCalledTimes(1);
      element.blur();
      await settle();
      expect(marks()).toBe(0);
      expect(onBlur).toHaveBeenCalledTimes(2);
    });
  },
);
