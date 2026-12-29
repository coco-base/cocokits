// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { need, openIds, setup, useStoreHooks, type Setup } from './fixtures';

useStoreHooks();

describe('hotkey', () => {
  const press = (init: KeyboardEventInit): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    document.body.dispatchEvent(event);
    return event;
  };

  it('does nothing and prevents nothing without an open toast', () => {
    const s = setup({ duration: 0 });
    s.store.connectViewport(s.viewport);
    const event = press({ code: 'F8' });
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses the viewport and prevents the key while a toast is open, and stops the timers', () => {
    const s = setup({ duration: 1000 });
    s.store.connectViewport(s.viewport);
    s.store.add({ id: 'a' });
    expect(press({ code: 'F8' }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(s.viewport);
    s.viewport.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(5000);
    expect(openIds(s.store)).toEqual(['a']);
  });

  it('leaves an already prevented event alone', () => {
    const s = setup({ duration: 0 });
    s.store.connectViewport(s.viewport);
    s.store.add({ id: 'a' });
    const event = new KeyboardEvent('keydown', { code: 'F8', bubbles: true, cancelable: true });
    event.preventDefault();
    document.body.dispatchEvent(event);
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    ['without Alt', { code: 'KeyT' }, false],
    ['with Alt', { code: 'KeyT', altKey: true }, true],
    ['Alt alone', { altKey: true }, false],
  ])('needs every entry of a custom hotkey: %s', (_row, init, focused) => {
    const s = setup({ duration: 0 });
    s.store.connectViewport(s.viewport, () => ['altKey', 'KeyT']);
    s.store.add({ id: 'a' });
    press(init);
    expect(document.activeElement === s.viewport).toBe(focused);
  });

  it('turns off with an empty hotkey', () => {
    const s = setup({ duration: 0 });
    s.store.connectViewport(s.viewport, () => []);
    s.store.add({ id: 'a' });
    expect(press({ code: 'F8' }).defaultPrevented).toBe(false);
  });

  it('lets the stack created first with an open toast take the key', () => {
    const first = setup({ duration: 0 });
    const second = setup({ duration: 0 });
    first.store.connectViewport(first.viewport);
    second.store.connectViewport(second.viewport);
    first.store.add({ id: 'a' });
    second.store.add({ id: 'b' });
    press({ code: 'F8' });
    expect(document.activeElement).toBe(first.viewport);
    first.store.close();
    first.viewport.blur();
    press({ code: 'F8' });
    expect(document.activeElement).toBe(second.viewport);
  });

  it('stops listening after the viewport is disconnected', () => {
    const s = setup({ duration: 0 });
    const disconnect = s.store.connectViewport(s.viewport);
    s.store.add({ id: 'a' });
    disconnect();
    expect(press({ code: 'F8' }).defaultPrevented).toBe(false);
  });
});

describe('focus', () => {
  /** A page button, then two toasts a and b (b is newer, so it comes first). */
  function withToasts(): Setup & { opener: HTMLButtonElement } {
    const s = setup({ duration: 0 });
    const opener = document.createElement('button');
    document.body.prepend(opener);
    s.store.connectViewport(s.viewport);
    s.store.add({ id: 'a', actionProps: { label: 'Undo' } });
    s.store.add({ id: 'b', actionProps: { label: 'Undo' } });
    return { ...s, opener };
  }
  const root = (s: Setup, id: string): HTMLElement => need(s.roots.get(id));

  it('never takes focus when a toast is added', () => {
    const s = withToasts();
    s.opener.focus();
    s.store.add({ id: 'c' });
    expect(document.activeElement).toBe(s.opener);
  });

  it.each([
    ['root', (r: HTMLElement) => r],
    ['action', (r: HTMLElement) => need(r.querySelector<HTMLElement>('.cck-toast__action'))],
    ['close', (r: HTMLElement) => need(r.querySelector<HTMLElement>('.cck-toast__close'))],
  ])('moves focus from the %s of a removed toast to the next shown toast', (_part, pick) => {
    const s = withToasts();
    pick(root(s, 'b')).focus();
    s.store.close('b');
    expect(document.activeElement).toBe(root(s, 'a'));
  });

  it('moves focus to the previous toast when the removed one is the last', () => {
    const s = withToasts();
    s.store.add({ id: 'c' });
    root(s, 'a').focus();
    s.store.close('a');
    expect(document.activeElement).toBe(root(s, 'b'));
  });

  it('returns focus to the remembered element when no toast is left, else to the viewport', () => {
    const s = withToasts();
    s.store.close('a');
    s.opener.focus();
    s.viewport.focus();
    root(s, 'b').focus();
    const focus = vi.spyOn(s.opener, 'focus');
    s.store.close('b');
    expect(document.activeElement).toBe(s.opener);
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);

    s.store.add({ id: 'c' });
    s.opener.remove();
    root(s, 'c').focus();
    s.store.close('c');
    expect(document.activeElement).toBe(s.viewport);
  });

  it('keeps focus that is on the viewport or outside the toasts', () => {
    const s = withToasts();
    s.viewport.focus();
    s.store.close('b');
    expect(document.activeElement).toBe(s.viewport);
    s.opener.focus();
    s.store.close('a');
    expect(document.activeElement).toBe(s.opener);
  });

  it('moves focus from a toast that becomes limited to the previous shown toast', () => {
    const s = withToasts();
    s.store.configure({ limit: 2 });
    root(s, 'a').focus();
    s.store.add({ id: 'c' });
    expect(root(s, 'a').hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(root(s, 'b'));
  });

  it('waits while the user is in the page around the frame of the toasts', async () => {
    const s = withToasts();
    root(s, 'b').focus();
    const page = { document: { hasFocus: () => true, activeElement: null } };
    vi.stubGlobal('parent', Object.assign(page, { parent: page }));
    const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    s.store.close('b');
    expect(document.activeElement).not.toBe(root(s, 'a'));
    hasFocus.mockReturnValue(true);
    window.dispatchEvent(new FocusEvent('focus'));
    await vi.advanceTimersByTimeAsync(20);
    vi.unstubAllGlobals();
    hasFocus.mockRestore();
    expect(document.activeElement).toBe(root(s, 'a'));
  });

  it('does not steal focus the user moved meanwhile', () => {
    const s = withToasts();
    root(s, 'b').focus();
    const other = document.createElement('button');
    document.body.append(other);
    s.store.close('b');
    other.focus();
    expect(document.activeElement).toBe(other);
  });
});
