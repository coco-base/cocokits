// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { toastDefaults } from '../index';
import { openIds, setup, useStoreHooks, type Setup } from './fixtures';

useStoreHooks();

describe('timer', () => {
  /** Each row sets a state, adds a 1000 ms toast and says whether it is open after 1000 ms. */
  const rows: [string, (s: Setup) => void, boolean][] = [
    ['nothing stops it', () => undefined, false],
    [
      'duration 0 never runs',
      (s) => {
        s.store.configure({ duration: 0 });
      },
      true,
    ],
    [
      'the pointer is over the viewport',
      (s) => {
        s.viewport.dispatchEvent(new Event('pointerenter'));
      },
      true,
    ],
    [
      'focus is inside the viewport',
      (s) => {
        s.viewport.dispatchEvent(new FocusEvent('focusin'));
      },
      true,
    ],
  ];
  it.each(rows)('%s', (_name, prepare, stillOpen) => {
    const s = setup({ duration: 1000 });
    s.store.connectViewport(s.viewport);
    prepare(s);
    s.store.add({ id: 'a', ...(_name.startsWith('duration 0') ? { duration: 0 } : {}) });
    vi.advanceTimersByTime(1000);
    expect(openIds(s.store).includes('a')).toBe(stillOpen);
  });

  it('leaving the viewport lets the timer finish with its remaining time', () => {
    const s = setup({ duration: 5000 });
    s.store.connectViewport(s.viewport);
    s.store.add({ id: 'a' });
    vi.advanceTimersByTime(3000);
    s.viewport.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(60_000);
    expect(openIds(s.store)).toEqual(['a']);
    s.viewport.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(1999);
    expect(openIds(s.store)).toEqual(['a']);
    vi.advanceTimersByTime(1);
    expect(openIds(s.store)).toEqual([]);
  });

  it('keeps the timer of a toast apart from its own duration', () => {
    const { store } = setup({ duration: 5000 });
    store.add({ id: 'short', duration: 1000 });
    store.add({ id: 'long' });
    vi.advanceTimersByTime(1000);
    expect(openIds(store)).toEqual(['long']);
  });

  it('restarts from the full duration on an update with a duration and on add with an open id', () => {
    const { store } = setup({ duration: 5000 });
    store.add({ id: 'a' });
    vi.advanceTimersByTime(4000);
    store.update('a', { duration: 5000 });
    vi.advanceTimersByTime(4000);
    expect(openIds(store)).toEqual(['a']);
    store.add({ id: 'a', description: 'again' });
    vi.advanceTimersByTime(4999);
    expect(openIds(store)).toEqual(['a']);
    vi.advanceTimersByTime(1);
    expect(openIds(store)).toEqual([]);
  });

  it('does not restart on an update without a duration', () => {
    const { store } = setup({ duration: 5000 });
    store.add({ id: 'a' });
    vi.advanceTimersByTime(4000);
    store.update('a', { description: 'text' });
    vi.advanceTimersByTime(1000);
    expect(openIds(store)).toEqual([]);
  });

  it('stops the timer of a closing toast', () => {
    const { store, exits } = setup({ duration: 1000 });
    exits.hold = true;
    const onClose = vi.fn();
    store.add({ id: 'a', onClose });
    store.close('a');
    vi.advanceTimersByTime(5000);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('page activity', () => {
    const setVisibility = (state: 'visible' | 'hidden'): void => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    const finish = (s: Setup): void => {
      setVisibility('visible');
      window.dispatchEvent(new Event('focus'));
      s.store.destroy();
    };

    it('stays open while hidden before add, then closes 1000 ms after the page is visible', () => {
      const s = setup({ duration: 1000 });
      setVisibility('hidden');
      s.store.connectViewport(s.viewport);
      s.store.add({ id: 'a' });
      vi.advanceTimersByTime(60_000);
      expect(openIds(s.store)).toEqual(['a']);
      setVisibility('visible');
      vi.advanceTimersByTime(999);
      expect(openIds(s.store)).toEqual(['a']);
      vi.advanceTimersByTime(1);
      expect(openIds(s.store)).toEqual([]);
      finish(s);
    });

    it.each([
      [
        'the page turns hidden',
        () => {
          setVisibility('hidden');
        },
        () => {
          setVisibility('visible');
        },
      ],
      [
        'the window blurs',
        () => window.dispatchEvent(new Event('blur')),
        () => window.dispatchEvent(new Event('focus')),
      ],
    ])('keeps the remaining time when %s at 400 ms', (_name, stop, resume) => {
      const s = setup({ duration: 1000 });
      s.store.connectViewport(s.viewport);
      s.store.add({ id: 'a' });
      vi.advanceTimersByTime(400);
      stop();
      vi.advanceTimersByTime(60_000);
      expect(openIds(s.store)).toEqual(['a']);
      resume();
      vi.advanceTimersByTime(599);
      expect(openIds(s.store)).toEqual(['a']);
      vi.advanceTimersByTime(1);
      expect(openIds(s.store)).toEqual([]);
      finish(s);
    });

    it('is not stopped by the blur of an element inside the viewport', () => {
      const s = setup({ duration: 1000 });
      const button = document.createElement('button');
      s.viewport.append(button);
      s.store.connectViewport(s.viewport);
      s.store.add({ id: 'a' });
      button.dispatchEvent(new Event('blur'));
      vi.advanceTimersByTime(1000);
      expect(openIds(s.store)).toEqual([]);
    });

    it('stays stopped when focus is inside the viewport and the window blurs', () => {
      const s = setup({ duration: 1000 });
      s.store.connectViewport(s.viewport);
      s.store.add({ id: 'a' });
      s.viewport.dispatchEvent(new FocusEvent('focusin'));
      window.dispatchEvent(new Event('blur'));
      vi.advanceTimersByTime(60_000);
      expect(openIds(s.store)).toEqual(['a']);
      finish(s);
    });

    it('stops nothing after disconnect', () => {
      const s = setup({ duration: 1000 });
      const disconnect = s.store.connectViewport(s.viewport);
      s.store.add({ id: 'a' });
      disconnect();
      window.dispatchEvent(new Event('blur'));
      vi.advanceTimersByTime(1000);
      expect(openIds(s.store)).toEqual([]);
      finish(s);
    });
  });
});

describe('defaults', () => {
  it('states duration and limit once, and a store without options runs on them', () => {
    expect(toastDefaults).toEqual({ duration: 5000, limit: 3 });
    const { store } = setup();
    const added = Array.from({ length: toastDefaults.limit + 1 }, (_, index) => store.add({ id: String(index) }));
    expect(
      store
        .list()
        .filter((toast) => toast.limited)
        .map((toast) => toast.id),
    ).toEqual([added[0]]);
    vi.advanceTimersByTime(toastDefaults.duration - 1);
    expect(openIds(store)).toHaveLength(added.length);
    vi.advanceTimersByTime(1);
    expect(openIds(store)).toEqual([added[0]]);
  });
});
