// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DismissReason } from '../index';
import { click, el, layerFor, press, tick } from './helpers';

const BOTH: DismissReason[] = ['escape', 'outside-press', 'focus-out'];
const FOCUS: DismissReason[] = ['focus-out'];
const PRESS = ['outside-press', 'pointerdown'];
const LEFT = ['focus-out', 'focusin'];

let inside: HTMLElement;
let outside: HTMLElement;

const focusable = (id: string): HTMLElement => {
  const element = el(id);
  element.tabIndex = 0;
  return element;
};
beforeEach(() => {
  inside = focusable('inside');
  outside = focusable('outside');
  inside.focus();
});

const send = (type: string, target: EventTarget = outside): void => {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, composed: true, cancelable: true }));
};
/** A press as a browser sends it: the focus moves at the `mousedown`, which follows the finger going up on touch. */
function tap(pointerType: string, target = outside): void {
  press(target, { pointerType });
  if (pointerType === 'touch') send('pointerup', target);
  send('mousedown', target);
  target.focus();
  if (pointerType !== 'touch') send('pointerup', target);
  click(target);
}

describe.each(['mouse', 'pen', 'touch'])('a %s press that moves the focus outside', (pointerType) => {
  it.each([true, false])('gives a layer one request, refused: %s', async (refuse) => {
    const { calls } = layerFor([inside], { dismissOn: BOTH, refuse });
    tap(pointerType);
    await tick();
    expect(calls).toEqual([PRESS]);
  });

  it('gives a focus-out to a layer that listens only to that', async () => {
    const { calls } = layerFor([inside], { dismissOn: FOCUS });
    tap(pointerType);
    await tick();
    expect(calls).toEqual([LEFT]);
  });

  it('gives a layer below a refused one nothing', async () => {
    const lowest = layerFor([el('lowest')], { dismissOn: FOCUS });
    const lower = layerFor([el('lower')], { dismissOn: BOTH });
    const upper = layerFor([inside], { dismissOn: BOTH, refuse: true });
    tap(pointerType);
    await tick();
    expect(upper.calls).toEqual([PRESS]);
    expect(lower.calls).toEqual([]);
    expect(lowest.calls).toEqual([]);
  });

  it('gives each layer below an accepted one its request', async () => {
    const lowest = layerFor([el('lowest')], { dismissOn: FOCUS });
    const lower = layerFor([el('lower')], { dismissOn: BOTH });
    const upper = layerFor([inside], { dismissOn: BOTH });
    tap(pointerType);
    await tick();
    expect(upper.calls).toEqual([PRESS]);
    expect(lower.calls).toEqual([PRESS]);
    expect(lowest.calls).toEqual([LEFT]);
  });

  it('counts a focus that the click handler moves as part of the press', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH, refuse: true });
    outside.addEventListener('click', () => {
      focusable('next').focus();
    });
    tap(pointerType);
    await tick();
    expect(calls).toEqual([PRESS]);
  });

  it('reports the next focus move after a refused press', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH, refuse: true });
    tap(pointerType);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    focusable('next').focus();
    await tick();
    expect(calls).toEqual([PRESS, LEFT]);
    inside.focus();
    tap(pointerType);
    await tick();
    outside.blur();
    outside.focus();
    await tick();
    expect(calls).toEqual([PRESS, LEFT, PRESS, LEFT]);
  });

  it('gives a focus-out when the app prevents the pointerdown', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    outside.addEventListener('pointerdown', (event) => {
      event.preventDefault();
    });
    tap(pointerType);
    await tick();
    expect(calls).toEqual([LEFT]);
  });
});

describe('a touch press that ends without a click', () => {
  it('gives the focus-out when the press is canceled', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    press(outside, { pointerType: 'touch' });
    outside.focus();
    await tick();
    expect(calls).toEqual([]);
    document.dispatchEvent(new Event('pointercancel'));
    expect(calls).toEqual([LEFT]);
    click(outside);
    expect(calls).toHaveLength(1);
  });

  it('gives the focus-out some time after a long press', () => {
    vi.useFakeTimers();
    try {
      const { calls } = layerFor([inside], { dismissOn: BOTH });
      press(outside, { pointerType: 'touch' });
      outside.focus();
      vi.advanceTimersByTime(5000);
      expect(calls).toEqual([]);
      send('pointerup');
      vi.advanceTimersByTime(5000);
      expect(calls).toEqual([LEFT]);
      click(outside);
      expect(calls).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not hold a focus move long after the finger went up', async () => {
    vi.useFakeTimers();
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    press(outside, { pointerType: 'touch' });
    send('pointerup');
    vi.advanceTimersByTime(5000);
    vi.useRealTimers();
    outside.focus();
    await tick();
    expect(calls).toEqual([LEFT]);
  });

  it('gives the focus-out before the next key or press', () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    press(outside, { pointerType: 'touch' });
    outside.focus();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(calls).toEqual([LEFT]);
    inside.focus();
    press(outside, { pointerType: 'touch' });
    outside.focus();
    press(inside, { pointerType: 'touch' });
    expect(calls).toEqual([LEFT, LEFT]);
  });

  it('gives nothing when the focus came back', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    press(outside, { pointerType: 'touch' });
    outside.focus();
    inside.focus();
    document.dispatchEvent(new Event('pointercancel'));
    await tick();
    expect(calls).toEqual([]);
  });

  it('gives a layer above, which listens only to the focus, its request at once', async () => {
    const lower = layerFor([el('lower')], { dismissOn: BOTH });
    const upper = layerFor([inside], { dismissOn: FOCUS });
    press(outside, { pointerType: 'touch' });
    outside.focus();
    await tick();
    expect(upper.calls).toEqual([LEFT]);
    expect(lower.calls).toEqual([]);
    click(outside);
    expect(lower.calls).toEqual([PRESS]);
  });
});

// WebKit sends the click of a tap on empty space only then. A browser test proves the click itself.
it('listens for a click on the html element while a layer exists', () => {
  const add = vi.spyOn(document.documentElement, 'addEventListener');
  const remove = vi.spyOn(document.documentElement, 'removeEventListener');
  const first = layerFor([inside]).layer;
  const second = layerFor([outside]).layer;
  expect(add).toHaveBeenCalledExactlyOnceWith('click', expect.any(Function));
  first.destroy();
  expect(remove).not.toHaveBeenCalled();
  second.destroy();
  expect(remove).toHaveBeenCalledExactlyOnceWith(...(add.mock.calls[0] ?? []));
});
