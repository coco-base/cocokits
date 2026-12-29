// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureFocusReturn } from '../index';

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

const add = (tag: string): HTMLElement => {
  const element = document.createElement(tag);
  document.body.append(element);
  return element;
};
const press = (): boolean => document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
const key = (name: string): boolean =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));

describe('captureFocusReturn and the focus ring', () => {
  it.each([
    ['a key', () => key('Escape'), { preventScroll: true, focusVisible: true }],
    ['a press', () => press(), { preventScroll: true }],
    ['code, with no input since it opened', () => undefined, { preventScroll: true }],
    ['a press after a key', () => key('a') && press(), { preventScroll: true }],
    ['a key after a press', () => press() && key('Enter'), { preventScroll: true, focusVisible: true }],
  ])('asks for the ring only when the keyboard was used last: closed by %s', (_name, close, options) => {
    const trigger = add('button');
    const focusReturn = captureFocusReturn({ getTrigger: () => trigger });
    const focus = vi.spyOn(trigger, 'focus');
    close();
    focusReturn.restore();
    expect(focus.mock.calls).toEqual([[options]]);
  });

  it('uses the input that closes the inner overlay when this trigger stands in for its opener', () => {
    const trigger = add('button');
    const menu = add('div');
    menu.innerHTML = '<button></button>';
    const dialog = add('div');
    dialog.innerHTML = '<button></button>';
    const outer = captureFocusReturn({ getTrigger: () => trigger, getContent: () => menu });
    const inner = captureFocusReturn({ getTrigger: () => menu.querySelector('button'), getContent: () => dialog });
    dialog.querySelector('button')?.focus();
    key('Enter');
    outer.restore();
    outer.destroy();
    menu.remove();
    const focus = vi.spyOn(trigger, 'focus');
    press();
    inner.restore();
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });

  it.each(['restore', 'destroy'] as const)('stops listening to the input after %s()', (end) => {
    const removed = vi.spyOn(document, 'removeEventListener');
    const focusReturn = captureFocusReturn({ getTrigger: () => add('button') });
    focusReturn[end]();
    focusReturn.destroy();
    const types = new Set(removed.mock.calls.map(([type]) => type));
    expect([...types]).toEqual(['keydown', 'pointerdown', 'mousedown']);
  });
});
