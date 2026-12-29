// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTriggerDismissLayer } from '../index';
import type { DismissReason } from '../index';
import { click, el, layerFor, press, tick } from './helpers';

const BOTH: DismissReason[] = ['escape', 'outside-press', 'focus-out'];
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

const send = (type: string, init: MouseEventInit & { pointerId?: number } = {}): void => {
  const event = new MouseEvent(type, { bubbles: true, composed: true, cancelable: true, ...init });
  if (init.pointerId !== undefined) Object.defineProperty(event, 'pointerId', { value: init.pointerId });
  outside.dispatchEvent(event);
};
const wait = (time: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, time));

describe.each(['mouse', 'pen', 'touch'])('a %s press whose handler moves the focus', (pointerType) => {
  it.each(['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])('asks once, moved at %s', async (type) => {
    const { calls } = layerFor([inside], { dismissOn: BOTH, refuse: true });
    const field = focusable('field');
    outside.addEventListener(type, () => {
      field.focus();
    });
    press(outside, { pointerType });
    await tick();
    for (const next of ['pointerup', 'mousedown', 'mouseup']) {
      send(next);
      await tick();
    }
    click(outside);
    await tick();
    expect(calls).toEqual([PRESS]);
  });

  it('forgets the press after its click', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH, refuse: true });
    press(outside, { pointerType });
    send('pointerup');
    click(outside);
    await tick();
    const button = focusable('button');
    button.addEventListener('click', () => {
      button.focus();
    });
    button.click();
    await tick();
    expect(calls).toEqual([PRESS, LEFT]);
  });

  it('keeps a layer below out when the refusing layer goes away', async () => {
    const lower = layerFor([el('lower')], { dismissOn: ['focus-out'] });
    const upper = layerFor([inside], {
      dismissOn: BOTH,
      onDismiss: (intent) => {
        intent.preventDefault();
        upper.layer.destroy();
      },
    });
    press(outside, { pointerType });
    if (pointerType !== 'touch') outside.focus();
    click(outside);
    outside.focus();
    await tick();
    expect(lower.calls).toEqual([]);
  });
});

it('gives the focus-out when the app stops the pointerdown of a mouse press', async () => {
  const { calls } = layerFor([inside], { dismissOn: BOTH });
  outside.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    outside.focus();
  });
  press(outside, { pointerType: 'mouse' });
  await tick();
  expect(calls).toEqual([LEFT]);
});

describe('a touch press', () => {
  it('asks a layer once when the layer above it goes away with the focus', async () => {
    const lower = layerFor([inside], { dismissOn: BOTH, refuse: true });
    const upper = layerFor([el('tip')]);
    inside.addEventListener('focusout', () => {
      upper.layer.destroy();
    });
    press(outside, { pointerType: 'touch' });
    outside.focus();
    await tick();
    expect(lower.calls).toEqual([]);
    click(outside);
    await tick();
    expect(lower.calls).toEqual([PRESS]);
  });

  it('is not decided by a click that code sends long after it', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    press(outside, { pointerType: 'touch' });
    send('pointerup');
    await wait(600);
    inside.click();
    expect(calls).toEqual([]);
  });

  it('is decided by its own click when a busy page delivers it late', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    press(outside, { pointerType: 'touch' });
    send('pointerup');
    await wait(600);
    send('click', { detail: 1 });
    expect(calls).toEqual([PRESS]);
  });

  it('goes on when another finger is canceled', () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    press(outside, { pointerType: 'touch' });
    send('pointercancel', { pointerId: 9 });
    click(outside);
    expect(calls).toEqual([PRESS]);
  });

  it('without a click gives the hold of a trigger layer back', async () => {
    const holdFocusOut = vi.fn<(held: boolean) => void>();
    const { stop } = createTriggerDismissLayer({
      trigger: () => inside,
      inside: () => [inside],
      parent: () => null,
      escape: () => true,
      press: () => true,
      holdFocusOut,
    });
    press(outside, { pointerType: 'touch' });
    await wait(600);
    expect(holdFocusOut).toHaveBeenLastCalledWith(true);
    send('pointerup');
    await wait(600);
    expect(holdFocusOut).toHaveBeenLastCalledWith(false);
    stop();
  });
});
