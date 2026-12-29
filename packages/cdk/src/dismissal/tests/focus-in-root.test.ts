// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { DismissReason } from '../index';
import { click, el, layerFor, press, tick } from './helpers';

const BOTH: DismissReason[] = ['escape', 'outside-press', 'focus-out'];
const LEFT = ['focus-out', 'focusin'];

function button(parent: ParentNode): HTMLButtonElement {
  const element = document.createElement('button');
  parent.append(element);
  return element;
}
const rootIn = (parent: ParentNode, mode: ShadowRootMode): ShadowRoot => {
  const host = document.createElement('div');
  parent.append(host);
  return host.attachShadow({ mode });
};

describe.each([
  ['open'],
  ['closed'],
  ['open', 'open'],
  ['open', 'closed'],
  ['closed', 'open'],
  ['closed', 'closed'],
] as const)('a focus that leaves a layer inside its root: %s %s', (...modes) => {
  const make = (): ShadowRoot => modes.reduce<ShadowRoot | HTMLElement>(rootIn, document.body) as ShadowRoot;

  it('gives one focus-out, as in the page', async () => {
    const root = make();
    const inside = button(root);
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    inside.focus();
    await tick();
    expect(calls).toEqual([]);
    button(root).focus();
    await tick();
    expect(calls).toEqual([LEFT]);
  });

  it('gives one focus-out for a move that the page hears too', async () => {
    const inside = button(make());
    const { calls } = layerFor([inside], { dismissOn: BOTH });
    inside.focus();
    button(document.body).focus();
    await tick();
    expect(calls).toEqual([LEFT]);
  });

  it('gives nothing for a move inside the layer or into a layer opened from it', async () => {
    const root = make();
    const content = document.createElement('div');
    root.append(content);
    const parent = layerFor([content], { dismissOn: BOTH });
    const first = button(content);
    const nested = button(root);
    layerFor([nested], { dismissOn: BOTH, getParent: () => parent.layer });
    first.focus();
    button(content).focus();
    nested.focus();
    await tick();
    expect(parent.calls).toEqual([]);
  });

  it.each(['mouse', 'touch'])('asks once for a %s press that moves the focus', async (pointerType) => {
    const root = make();
    const inside = button(root);
    const outside = button(root);
    const { calls } = layerFor([inside], { dismissOn: BOTH, refuse: true });
    inside.focus();
    press(outside, { pointerType });
    outside.focus();
    click(outside);
    await tick();
    expect(calls).toEqual([['outside-press', 'pointerdown']]);
  });

  it('hears the root of an element that appears after the layer', async () => {
    const elements: Element[] = [el('page')];
    const { calls } = layerFor(elements, { dismissOn: BOTH });
    const root = make();
    const inside = button(root);
    elements.push(inside);
    inside.focus();
    await tick();
    button(root).focus();
    await tick();
    expect(calls).toEqual([LEFT]);
  });
});

it('gives a focus-out when the focus goes from an inner root to the root around it', async () => {
  const outer = rootIn(document.body, 'closed');
  const inside = button(rootIn(outer, 'closed'));
  const { calls } = layerFor([inside], { dismissOn: BOTH });
  inside.focus();
  button(outer).focus();
  await tick();
  expect(calls).toEqual([LEFT]);
});

it('listens on a root until its last layer is gone', async () => {
  const root = rootIn(document.body, 'open');
  const add = vi.spyOn(root, 'addEventListener');
  const remove = vi.spyOn(root, 'removeEventListener');
  const elsewhere = layerFor([el('page')]).layer;
  const first = layerFor([button(root)]).layer;
  const second = layerFor([button(root)]).layer;
  await tick();
  expect(add).toHaveBeenCalledOnce();
  first.destroy();
  await tick();
  expect(remove).not.toHaveBeenCalled();
  second.destroy();
  await tick();
  expect(remove).toHaveBeenCalledExactlyOnceWith(...(add.mock.calls[0] ?? []));
  elsewhere.destroy();
});
