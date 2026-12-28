// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { createFocusVisit } from '../index';
import { mount } from './helpers';

afterEach(() => {
  document.body.replaceChildren();
});

/** A group with a visit. `heard` lists the starts and the ends that it told. */
function setup() {
  const { byId } = mount(
    '<div id="root"><button id="a">a</button><button id="b">b</button></div><button id="out">out</button>',
  );
  const root = byId('root');
  const isInside = (node: EventTarget | null): boolean => node instanceof Node && root.contains(node);
  const visit = createFocusVisit();
  const heard: string[] = [];
  root.addEventListener('focusin', (event) => {
    visit.enter(event, isInside, () => heard.push('enter'));
  });
  root.addEventListener('focusout', (event) => {
    visit.leave(event, isInside, () => heard.push('leave'));
  });
  return { byId, root, isInside, visit, heard };
}

describe('createFocusVisit', () => {
  it('tells one start and one end for each visit', () => {
    const { byId, heard } = setup();

    byId('a').focus();
    expect(heard).toEqual(['enter']);
    byId('out').focus();
    expect(heard).toEqual(['enter', 'leave']);
    byId('b').focus();
    byId('out').focus();
    expect(heard).toEqual(['enter', 'leave', 'enter', 'leave']);
  });

  it('tells nothing for a move inside', async () => {
    const { byId, heard } = setup();

    byId('a').focus();
    byId('b').focus();
    await Promise.resolve();

    expect(heard).toEqual(['enter']);
  });

  it('tells nothing for a `focusout` that keeps the focus, and one end for the leave after it', async () => {
    const { byId, heard } = setup();
    byId('a').focus();

    byId('a').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await Promise.resolve();
    byId('a').dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: null }));
    expect(heard).toEqual(['enter']);

    byId('out').focus();
    expect(heard).toEqual(['enter', 'leave']);
  });

  it('tells the start of the next visit after the focused element was removed without an event', async () => {
    const { byId, root, heard } = setup();
    byId('a').focus();
    const silence = (event: Event): void => {
      event.stopImmediatePropagation();
    };
    window.addEventListener('focusout', silence, true);
    byId('a').remove();
    window.removeEventListener('focusout', silence, true);
    await Promise.resolve();
    expect(root.contains(document.activeElement)).toBe(false);

    byId('b').focus();

    expect(heard).toEqual(['enter', 'enter']);
  });
});

/** Settles a visit whose popup has closed while `focused` has the focus. Returns the `focusout` events of the root. */
function settleWith(focused: 'a' | 'out' | null, returns = true): FocusEvent[] {
  const { byId, root, isInside, visit } = setup();
  if (focused) byId(focused).focus();
  const events: FocusEvent[] = [];
  root.addEventListener('focusout', (event) => events.push(event));
  visit.returns = returns;
  visit.settle(root, isInside);
  return events;
}

describe('settle', () => {
  it('sends one `focusout` with the element that has the focus now', () => {
    const events = settleWith('out');

    expect(events.map((event) => event.relatedTarget)).toEqual([document.querySelector('#out')]);
    expect(events[0]).toMatchObject({ bubbles: true, composed: true });
  });

  it('sends one `focusout` with `null` when no element has the focus', () => {
    expect(settleWith(null).map((event) => event.relatedTarget)).toEqual([null]);
  });

  it('sends nothing when the focus came back', () => {
    expect(settleWith('a')).toEqual([]);
  });

  it('sends nothing when the visit has ended before', () => {
    expect(settleWith('out', false)).toEqual([]);
  });

  it('ends the visit once', () => {
    const { byId, root, isInside, visit, heard } = setup();
    byId('out').focus();
    visit.returns = true;

    visit.settle(root, isInside);
    visit.settle(root, isInside);

    expect(heard).toEqual(['leave']);
  });
});
