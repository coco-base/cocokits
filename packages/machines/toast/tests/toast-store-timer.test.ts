// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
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
});
