// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { useLoadingAnnouncer } from '@cocokits/vue-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogContent, DialogRoot, DialogTitle } from '../index';
import { dialog, mountView, stubOverlayBrowser } from './fixtures';

const FRAME = 16;

/** A control that is loading from its first render. */
const City = defineComponent({
  setup() {
    const element = ref<HTMLInputElement | null>(null);
    const described = useLoadingAnnouncer({
      getElement: () => element.value,
      getLoading: () => true,
      descriptionId: 'city-loading',
      getDescription: () => 'Loading…',
      getAnnouncement: (name) => `${name}: loading`,
    });
    return () =>
      h('label', [
        'City',
        h('input', {
          ref: element,
          'aria-busy': 'true',
          'aria-describedby': described.value ? 'city-loading' : undefined,
        }),
      ]);
  },
});

async function wait(ms: number): Promise<void> {
  vi.advanceTimersByTime(ms);
  await nextTick();
}

/** The loading descriptions and live regions of the page that are not in the dialog. */
const outside = (): Element[] =>
  Array.from(document.querySelectorAll('#city-loading, [aria-live]')).filter((element) => !dialog()?.contains(element));

beforeEach(() => {
  vi.useFakeTimers();
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

describe('a loading control in an open Dialog', () => {
  it('has its description and its live region in the dialog, and speaks there', async () => {
    mountView(() =>
      h(DialogRoot, { defaultOpen: true }, () =>
        h(DialogContent, null, () => [h(DialogTitle, null, () => 'Address'), h(City)]),
      ),
    );
    await nextTick();
    expect(dialog()?.matches(':modal')).toBe(true);
    await wait(FRAME);
    const input = screen.getByLabelText('City');
    const region = dialog()?.querySelector('[aria-live="polite"]');
    expect(dialog()?.querySelector('#city-loading')?.textContent).toBe('Loading…');
    expect(dialog()?.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
    expect(region?.textContent).toBe('');
    expect(outside()).toEqual([]);
    expect(input.getAttribute('aria-describedby')).toBe('city-loading');

    input.focus();
    expect(document.activeElement).toBe(input);
    await wait(1000);
    expect(region?.textContent).toBe('City: loading');
    expect(outside()).toEqual([]);
  });
});
