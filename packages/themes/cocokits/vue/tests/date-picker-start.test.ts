// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, type Component } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatePickerRoot, DateRangePickerRoot } from '../src/index';

// jsdom has no top layer and no resize observer, which the open popup needs.
beforeEach(() => {
  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement): void {
    this.style.display = 'block';
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const cases: readonly (readonly [name: string, root: Component])[] = [
  ['DatePickerRoot', DatePickerRoot],
  ['DateRangePickerRoot', DateRangePickerRoot],
];

describe('the start of the calendar in the themed pickers', () => {
  it.each(cases)('%s forwards defaultFocusedValue', async (_name, root) => {
    render(() => h(root, { ariaLabel: 'Visit', defaultOpen: true, defaultFocusedValue: '1990-06-15' }));
    await vi.waitFor(() => {
      expect(document.querySelector('.cck-calendar__heading')?.textContent).toBe('June 1990');
    });
  });
});
