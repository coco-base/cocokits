// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectFocusGuards } from '../../focus';
import type { DismissReason } from '../index';
import { el, layerFor, press, tick } from './helpers';

const BOTH: DismissReason[] = ['escape', 'outside-press', 'focus-out'];
const LEFT = ['focus-out', 'focusin'];

const focusable = (id: string, parent: Element = document.body): HTMLElement => {
  const element = el(id, parent);
  element.tabIndex = 0;
  return element;
};

let trigger: HTMLElement;
let after: HTMLElement;
let content: HTMLElement;
let inside: HTMLElement;
let start: HTMLElement;
let end: HTMLElement;

beforeEach(() => {
  trigger = focusable('trigger');
  after = focusable('after');
  start = focusable('start');
  content = el('content');
  inside = focusable('inside', content);
  end = focusable('end');
});

interface Refuse {
  refuse: boolean;
}
/** Connects a layer with its guards. An adapter may add either one first, and an outer layer is always there before. */
function open(first: string, { refuse }: Refuse, getParent: () => object | null = () => null) {
  const guard = () =>
    connectFocusGuards({ getContent: () => content, getTrigger: () => trigger, getGuards: () => [start, end] });
  const layer = () => layerFor([trigger, content], { dismissOn: BOTH, refuse, getParent: getParent as never });
  if (first === 'the layer') {
    const made = layer();
    return { ...made, guards: guard() };
  }
  const guards = guard();
  return { ...layer(), guards };
}

// A browser can round the time of an event, so two moves can have the same one.
describe.each([
  { first: 'the guards', times: 'own' },
  { first: 'the layer', times: 'own' },
  { first: 'the guards', times: 'equal' },
  { first: 'the layer', times: 'equal' },
])('one Tab over a guard, $first first, $times times', ({ first, times }) => {
  beforeEach(() => {
    if (times === 'equal') vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(1);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    { name: 'Tab', guard: () => end, to: () => after },
    { name: 'Shift+Tab', guard: () => start, to: () => trigger },
  ])('$name asks once and the next move asks again', async ({ guard, to }) => {
    const { calls, guards } = open(first, { refuse: true });
    inside.focus();
    await tick();
    guard().focus();
    expect(document.activeElement).toBe(to());
    await tick();
    expect(calls).toEqual([LEFT]);
    focusable('next').focus();
    await tick();
    expect(calls).toEqual([LEFT, LEFT]);
    guards.destroy();
  });

  it.each(['open', 'closed'] as const)('asks once when the trigger passes the focus into its %s root', async (mode) => {
    const inner = document.createElement('button');
    trigger.attachShadow({ mode }).append(inner);
    trigger.focus = () => {
      inner.focus();
    };
    const { calls, guards } = open(first, { refuse: true });
    inside.focus();
    await tick();
    start.focus();
    await tick();
    expect(calls).toEqual([LEFT]);
    guards.destroy();
  });

  it('asks with the place where the focus ends', async () => {
    const { intents, guards } = open(first, { refuse: true });
    inside.focus();
    end.focus();
    await tick();
    expect(intents.map((intent) => intent.event.target)).toEqual([after]);
    guards.destroy();
  });

  it('asks once when nothing follows the trigger', async () => {
    const { calls, guards } = open(first, { refuse: true });
    after.remove();
    // Everything after the trigger is the popup and its guards.
    inside.focus();
    end.focus();
    expect(document.activeElement).toBe(document.body);
    await tick();
    expect(calls).toEqual([LEFT]);
    guards.destroy();
  });

  it('asks again for a press after a refused Tab', async () => {
    const { calls, guards } = open(first, { refuse: true });
    inside.focus();
    end.focus();
    await tick();
    const next = focusable('next');
    press(next, { pointerType: 'mouse' });
    next.focus();
    await tick();
    expect(calls).toEqual([LEFT, ['outside-press', 'pointerdown']]);
    guards.destroy();
  });

  it('keeps the layer around the trigger open: the focus is still in it', async () => {
    const outer = el('outer');
    outer.append(trigger, after);
    const parent = layerFor([outer], { dismissOn: BOTH });
    const { calls, guards } = open(first, { refuse: false }, () => parent.layer);
    inside.focus();
    start.focus();
    await tick();
    inside.focus();
    end.focus();
    await tick();
    expect(calls).toEqual([LEFT, LEFT]);
    expect(parent.calls).toEqual([]);
    guards.destroy();
  });
});

describe('two moves in one task', () => {
  it('counts only the place where the focus ends', async () => {
    const { calls, intents } = layerFor([inside], { dismissOn: BOTH, refuse: true });
    inside.focus();
    trigger.focus();
    after.focus();
    await tick();
    expect(calls).toEqual([LEFT]);
    expect(intents[0]?.event.target).toBe(after);
  });

  it('asks nothing when the focus comes back', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    inside.focus();
    after.focus();
    inside.focus();
    await tick();
    expect(calls).toEqual([]);
  });

  it('asks for each of two moves in two tasks', async () => {
    const { calls } = layerFor([inside], { dismissOn: BOTH, refuse: true });
    inside.focus();
    trigger.focus();
    await tick();
    after.focus();
    await tick();
    expect(calls).toEqual([LEFT, LEFT]);
  });
});

it('ignores the event of a move that has already moved on', async () => {
  // Chromium and WebKit run microtasks between two listeners: the layers were asked for the next move before they hear
  // the first one. jsdom cannot do that, so the first event comes by hand.
  const { calls, intents } = layerFor([inside], { dismissOn: BOTH, refuse: true });
  inside.focus();
  await tick();
  // The browser's own event of the first move is kept from the layers.
  window.addEventListener(
    'focusin',
    (event) => {
      event.stopImmediatePropagation();
    },
    { capture: true, once: true },
  );
  trigger.focus();
  const first = new FocusEvent('focusin', { bubbles: true });
  after.focus();
  await tick();
  trigger.dispatchEvent(first);
  await tick();
  expect(calls).toEqual([LEFT]);
  expect(intents[0]?.event.target).toBe(after);
});
