// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createToastManager } from '../index';
import { ids, need, openIds, setup, useStoreHooks, type Setup } from './fixtures';

useStoreHooks();

describe('add, update and close', () => {
  it('lists newest first, merges an update and closes one or all', () => {
    const { store } = setup({ duration: 0 });
    const a = store.add({ id: 'a', description: 'first' });
    const b = store.add({ id: 'b', description: 'second', type: 'info' });
    expect([a, b, ids(store)]).toEqual(['a', 'b', ['b', 'a']]);
    store.update('b', { title: 'Title' });
    expect(store.list()[0]).toMatchObject({ id: 'b', title: 'Title', description: 'second', type: 'info', open: true });
    store.close('a');
    expect(store.list().map((toast) => toast.id)).toEqual(['b']);
    store.add({ id: 'c' });
    store.close();
    expect(store.list()).toEqual([]);
  });

  it('generates an id on the client and updates an open id in place', () => {
    const { store } = setup({ duration: 0 });
    const id = store.add({ description: 'one' });
    expect(id).toMatch(/^cck-toast-\d+$/);
    store.add({ id, description: 'two' });
    store.add({ id: 'other' });
    expect(store.list().map((toast) => [toast.id, toast.description])).toEqual([
      ['other', undefined],
      [id, 'two'],
    ]);
  });

  it('ignores an update of an unknown or closing toast', () => {
    const { store, exits } = setup({ duration: 0 });
    exits.hold = true;
    store.add({ id: 'a', description: 'x' });
    store.close('a');
    store.update('a', { description: 'y' });
    store.update('nope', { description: 'y' });
    expect(store.list()[0]).toMatchObject({ description: 'x', open: false });
  });

  it('notifies the listeners and stops after unsubscribe', () => {
    const { store } = setup({ duration: 0 });
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    store.add({ id: 'a' });
    const calls = listener.mock.calls.length;
    expect(calls).toBeGreaterThan(0);
    stop();
    store.add({ id: 'b' });
    expect(listener).toHaveBeenCalledTimes(calls);
  });

  it('keeps nothing on the server', () => {
    const { store } = setup();
    vi.stubGlobal('document', undefined);
    const id = store.add({ id: 'a' });
    vi.unstubAllGlobals();
    expect(id).toBe('a');
    expect(store.list()).toEqual([]);
  });
});

describe('limit', () => {
  it('limits the oldest toasts and shows them again, newer first', () => {
    const { store } = setup({ duration: 1000, limit: 2 });
    for (const id of ['a', 'b', 'c', 'd']) store.add({ id });
    const limited = (): string[] =>
      store
        .list()
        .filter((toast) => toast.limited)
        .map((toast) => toast.id);
    expect(limited()).toEqual(['b', 'a']);
    store.close('d');
    expect(limited()).toEqual(['a']);
  });

  it('does not run the timer of a limited toast, and runs it when it is shown again', () => {
    const { store } = setup({ duration: 1000, limit: 1 });
    store.add({ id: 'a' });
    vi.advanceTimersByTime(600);
    store.add({ id: 'b', duration: 0 });
    vi.advanceTimersByTime(5000);
    expect(openIds(store)).toEqual(['b', 'a']);
    expect(store.list().find((toast) => toast.id === 'a')?.limited).toBe(true);
    store.close('b');
    expect(store.list()[0]).toMatchObject({ id: 'a', limited: false });
    vi.advanceTimersByTime(399);
    expect(openIds(store)).toEqual(['a']);
    vi.advanceTimersByTime(1);
    expect(openIds(store)).toEqual([]);
  });

  it('applies a new limit from configure', () => {
    const { store } = setup({ duration: 0, limit: 3 });
    for (const id of ['a', 'b', 'c']) store.add({ id });
    store.configure({ limit: 1 });
    expect(store.list().map((toast) => toast.limited)).toEqual([false, true, true]);
  });
});

describe('close and remove', () => {
  it('calls onClose once at once, keeps the toast closed during the exit, then removes it and calls onRemove once', () => {
    const { store, exits } = setup({ duration: 0 });
    exits.hold = true;
    const onClose = vi.fn();
    const onRemove = vi.fn();
    store.add({ id: 'a', onClose, onRemove });
    store.close('a');
    store.close('a');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onRemove).not.toHaveBeenCalled();
    expect(store.list()[0]).toMatchObject({ id: 'a', open: false });
    exits.finish();
    expect(store.list()).toEqual([]);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('removes at once when no animation runs', () => {
    const { store } = setup({ duration: 0 });
    const onRemove = vi.fn();
    store.add({ id: 'a', onRemove });
    store.close('a');
    expect(store.list()).toEqual([]);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'the timer',
      () => {
        vi.advanceTimersByTime(1000);
      },
    ],
    [
      'a call',
      (s: Setup) => {
        s.store.close('a');
      },
    ],
    [
      'Escape on the toast',
      (s: Setup) => {
        s.store.send('a', { type: 'ROOT.ESCAPE', event: new Event('keydown') });
      },
    ],
    [
      'the close part',
      (s: Setup) => {
        s.store.send('a', { type: 'CLOSE.CLICK', event: new Event('click') });
      },
    ],
    [
      'the action',
      (s: Setup) => {
        s.store.send('a', { type: 'ACTION.CLICK', event: new Event('click') });
      },
    ],
  ])('closes through %s', (_cause, close) => {
    const s = setup({ duration: 1000 });
    const onClose = vi.fn();
    s.store.add({ id: 'a', onClose });
    close(s);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(s.store.list()).toEqual([]);
  });

  it('runs the action before the toast closes', () => {
    const { store } = setup({ duration: 0 });
    const order: string[] = [];
    store.add({
      id: 'a',
      actionProps: { label: 'Undo', onClick: () => order.push(`click:${String(store.list()[0]?.open)}`) },
      onClose: () => order.push('close'),
    });
    store.send('a', { type: 'ACTION.CLICK', event: new Event('click') });
    expect(order).toEqual(['click:true', 'close']);
  });

  it('replaces a closing toast when its id is added again', () => {
    const { store, exits } = setup({ duration: 0 });
    exits.hold = true;
    const onRemove = vi.fn();
    store.add({ id: 'a', onRemove });
    store.close('a');
    store.add({ id: 'a', description: 'new' });
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(store.list()).toHaveLength(1);
    expect(store.list()[0]).toMatchObject({ open: true, description: 'new' });
  });
});

describe('announcement', () => {
  it('announces the text without the action and close parts, then the alt text, in the region of the priority', () => {
    const { store, layer } = setup({ duration: 0 });
    store.add({
      id: 'a',
      title: 'Saved',
      description: 'File moved',
      priority: 'high',
      actionProps: { label: 'Undo', altText: 'Press U to undo' },
    });
    expect(layer.check).toHaveBeenCalled();
    expect(layer.raise).toHaveBeenCalled();
    expect(layer.announce.mock.calls).toEqual([['Saved File moved Press U to undo', 'high']]);
  });

  it('leaves out the text inside the icon part', () => {
    const { store, layer, roots } = setup({ duration: 0 });
    store.add({ id: 'a', title: 'Saved', icon: 'info' });
    const root = need(roots.get('a'));
    root.insertAdjacentHTML('afterbegin', '<span class="cck-toast__icon"><i>glyph</i></span>');
    store.update('a', { title: 'Saved twice' });
    expect(layer.announce.mock.calls.map((call: unknown[]) => call[0])).toEqual(['Saved', 'Saved twice']);
  });

  it('announces an update only when its text changed', () => {
    const { store, layer } = setup({ duration: 0 });
    store.add({ id: 'a', description: 'one' });
    store.update('a', { type: 'info' });
    store.update('a', { description: 'two' });
    expect(layer.announce.mock.calls.map((call: unknown[]) => call[0])).toEqual(['one', 'two']);
  });

  it('checks the layer place before an update and uses the low priority by default', () => {
    const { store, layer } = setup({ duration: 0 });
    store.add({ id: 'a', description: 'one' });
    layer.check.mockClear();
    store.update('a', { description: 'two' });
    expect(layer.check).toHaveBeenCalledTimes(1);
    expect(layer.announce).toHaveBeenLastCalledWith('two', 'low');
  });
});

describe('manager', () => {
  it('replays calls made before it is attached, in order, with the same ids', () => {
    const manager = createToastManager();
    const id = manager.add({ description: 'early' });
    manager.update(id, { description: 'edited' });
    const { store } = setup({ duration: 0 });
    manager.attach(store);
    expect(store.list()).toMatchObject([{ id, description: 'edited' }]);
    manager.close(id);
    expect(store.list()).toEqual([]);
  });

  it('works through the target after attach and drops it on detach', () => {
    const manager = createToastManager();
    const { store } = setup({ duration: 0 });
    const detach = manager.attach(store);
    manager.add({ id: 'a' });
    expect(ids(store)).toEqual(['a']);
    detach();
    manager.add({ id: 'b' });
    expect(ids(store)).toEqual(['a']);
    manager.attach(store);
    expect(ids(store)).toEqual(['b', 'a']);
  });

  it('keeps nothing on the server', () => {
    const manager = createToastManager();
    vi.stubGlobal('document', undefined);
    manager.add({ id: 'a' });
    vi.unstubAllGlobals();
    const { store } = setup({ duration: 0 });
    manager.attach(store);
    expect(store.list()).toEqual([]);
  });
});

describe('destroy', () => {
  it('stops the timers and drops the toasts without a callback', () => {
    const { store } = setup({ duration: 1000 });
    const onClose = vi.fn();
    store.add({ id: 'a', onClose });
    store.destroy();
    vi.advanceTimersByTime(5000);
    expect(onClose).not.toHaveBeenCalled();
    expect(store.list()).toEqual([]);
  });
});
