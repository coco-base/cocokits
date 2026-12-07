import { cleanup } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { vi } from 'vitest';
import { ToastProvider, ToastViewport, useToastManager, type ToastManager } from '../index';
import { mountView } from '../../internal/tests/mount-helpers';
import { defineComponent } from 'vue';

export { mountView };

/** Emulates the browser features jsdom lacks: the popover methods and a frame that runs on a timer. */
export function stubToastBrowser(): void {
  // jsdom hides a `[popover]` that was never shown, and cannot focus inside it; the stub shows it like the browser.
  HTMLElement.prototype.showPopover = vi.fn(function showPopover(this: HTMLElement): void {
    this.style.display = 'block';
  });
  HTMLElement.prototype.hidePopover = vi.fn();
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => setTimeout(run, 16));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
}

/** Undoes {@link stubToastBrowser} and clears the page. */
export function resetToastBrowser(): void {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
}

/** Lets the render and the layer settle: a macrotask, then the pending timers of the given time. */
export async function flush(ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
}

export interface Handle {
  manager: ToastManager;
}

/** Reads the manager of the Provider it sits in, so a test can call it. */
export function managerProbe(handle: Handle): VNode {
  return h(
    defineComponent({
      setup() {
        const manager = useToastManager();
        handle.manager = manager;
        return () => null;
      },
    }),
  );
}

/** A Provider with a Viewport and a probe; the handle gets the manager. */
export function stack(
  handle: Handle,
  options: { provider?: Record<string, unknown>; viewport?: Record<string, unknown>; content?: () => VNode[] } = {},
): ReturnType<typeof mountView> {
  return mountView(() => [
    h(ToastProvider, options.provider ?? {}, () => [
      managerProbe(handle),
      h(ToastViewport, options.viewport ?? {}, options.content),
    ]),
  ]);
}

/** The toast roots in the page, newest first. */
export const roots = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-toast')];
export const viewportElement = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-toast__viewport');
  if (!element) throw new Error('No viewport');
  return element;
};
