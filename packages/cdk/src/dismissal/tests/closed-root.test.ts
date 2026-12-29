// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createTriggerDismissLayer, type DismissReason } from '../index';
import { el, layerFor, press, tick } from './helpers';

const BOTH: DismissReason[] = ['escape', 'outside-press', 'focus-out'];

/** Two buttons in a closed shadow root, or in one inside another. `hit` is what the browser finds at a point. */
function setup(nested: boolean) {
  const outer = el('host').attachShadow({ mode: 'closed' });
  const box = nested ? outer.appendChild(document.createElement('div')) : null;
  const root = box?.attachShadow({ mode: 'closed' }) ?? outer;
  const own = root.appendChild(document.createElement('button'));
  const other = root.appendChild(document.createElement('button'));
  const hit: { element: Element | null } = { element: own };
  if (box) Object.assign(outer, { elementFromPoint: () => box });
  Object.assign(root, { elementFromPoint: () => hit.element });
  return { root, own, other, hit };
}
const AT = { clientX: 20, clientY: 20 };

describe.each([false, true])('a layer in a closed shadow root, nested: %s', (nested) => {
  it('tells a press inside from a press outside', () => {
    const { own, other, hit } = setup(nested);
    const { calls } = layerFor([own]);
    press(own, AT);
    expect(calls).toEqual([]);
    hit.element = other;
    press(other, AT);
    expect(calls).toEqual([['outside-press', 'pointerdown']]);
    press(el('page'), AT);
    expect(calls).toHaveLength(2);
  });

  it('tells a focus inside from a focus outside', async () => {
    const { own } = setup(nested);
    const { calls } = layerFor([own], { dismissOn: BOTH });
    own.focus();
    await tick();
    expect(calls).toEqual([]);
    const page = el('page');
    page.tabIndex = 0;
    page.focus();
    await tick();
    expect(calls).toEqual([['focus-out', 'focusin']]);
  });

  it('holds the focus-out of a list only for a press outside', () => {
    const { own, other, hit } = setup(nested);
    const holdFocusOut = vi.fn();
    const { stop } = createTriggerDismissLayer({
      trigger: () => own,
      inside: () => [own],
      parent: () => null,
      escape: () => true,
      press: () => true,
      holdFocusOut,
    });
    press(own, AT);
    expect(holdFocusOut).not.toHaveBeenCalled();
    hit.element = other;
    press(other, AT);
    expect(holdFocusOut).toHaveBeenCalledWith(true);
    stop();
  });
});

describe('a press whose target the browser cannot tell', () => {
  const PRESSED = [['outside-press', 'pointerdown']];

  it('is outside when the point shows an element of the page', () => {
    const { own, other, hit } = setup(false);
    const { calls } = layerFor([own, el('page')]);
    hit.element = document.getElementById('page');
    press(other, AT);
    expect(calls).toEqual(PRESSED);
  });

  it('is outside when a script sent it without a point', () => {
    const { own, other } = setup(false);
    const { calls } = layerFor([own]);
    press(other);
    expect(calls).toEqual(PRESSED);
  });

  it('is outside in a browser that finds no element', () => {
    const { root, own, other } = setup(false);
    Object.assign(root, { elementFromPoint: undefined });
    const { calls } = layerFor([own]);
    press(other, AT);
    expect(calls).toEqual(PRESSED);
  });
});
