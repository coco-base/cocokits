// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, resetToastBrowser, stack, stubToastBrowser, type Handle } from './fixtures';

const handle = {} as Handle;
beforeEach(() => {
  stubToastBrowser();
  vi.useFakeTimers();
});
afterEach(resetToastBrowser);

const region = (live: 'polite' | 'assertive'): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[role="status"][aria-live="${live}"]`);
  if (!element) throw new Error(`No ${live} region`);
  return element;
};

describe('Toast announcer', () => {
  it('has both regions before the first toast, atomic and outside the viewport', async () => {
    stack(handle);
    await flush(0);
    for (const live of ['polite', 'assertive'] as const) {
      expect(region(live).getAttribute('aria-atomic')).toBe('true');
      expect(region(live).closest('.cck-toast__viewport')).toBeNull();
      expect(region(live).textContent).toBe('');
    }
    expect(document.querySelector('.cck-toast__viewport')?.hasAttribute('aria-live')).toBe(false);
  });

  it('announces the text of a toast in the region of its priority one frame later, then removes it', async () => {
    stack(handle);
    await flush(20);
    handle.manager.add({
      id: 'a',
      title: 'Saved',
      description: 'All done',
      actionProps: { label: 'Undo', altText: 'Restore it' },
      duration: 0,
    });
    await flush(1);
    expect(region('polite').textContent).toBe('');
    await flush(20);
    expect(region('polite').textContent).toBe('Saved All done Restore it');
    expect(region('assertive').textContent).toBe('');
    await flush(1100);
    expect(region('polite').textContent).toBe('');
    expect(document.querySelector('.cck-toast')?.hasAttribute('aria-live')).toBe(false);
  });

  it('announces a high priority toast in the assertive region, and an update only when the text changed', async () => {
    stack(handle);
    await flush(20);
    handle.manager.add({ id: 'a', description: 'Failed', priority: 'high', duration: 0 });
    await flush(20);
    expect(region('assertive').textContent).toBe('Failed');
    await flush(1100);
    handle.manager.update('a', { type: 'error' });
    await flush(40);
    expect(region('assertive').textContent).toBe('');
    handle.manager.update('a', { description: 'Failed again' });
    await flush(40);
    expect(region('assertive').textContent).toBe('Failed again');
  });
});
