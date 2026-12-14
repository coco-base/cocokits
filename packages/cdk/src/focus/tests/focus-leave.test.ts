// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { whenFocusLeaves } from '../index';
import { mount } from './helpers';

afterEach(() => {
  document.body.replaceChildren();
});

function setup() {
  const { host, byId } = mount(
    '<div id="in"><button id="a">a</button><button id="b">b</button></div><button id="out">out</button>',
  );
  const root = byId('in');
  const leave = vi.fn();
  const isInside = (node: EventTarget | null): boolean => node instanceof Node && root.contains(node);
  const focusOut = (relatedTarget: Element | null): void => {
    const first = byId('a');
    first.focus();
    // Once: the real `focusout` events of the focus calls the test makes next are not the ones under test.
    first.addEventListener(
      'focusout',
      (event) => {
        whenFocusLeaves(event, isInside, leave);
      },
      { once: true },
    );
    first.dispatchEvent(new FocusEvent('focusout', { relatedTarget }));
  };
  return { host, byId, leave, focusOut };
}

describe('whenFocusLeaves', () => {
  it('does nothing when focus moves to an element inside', () => {
    const { byId, leave, focusOut } = setup();
    focusOut(byId('b'));
    expect(leave).not.toHaveBeenCalled();
  });

  it('runs at once when focus moves to an element outside', () => {
    const { byId, leave, focusOut } = setup();
    focusOut(byId('out'));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('waits for a focus call that gives no related target, and ignores it when focus stays inside', async () => {
    const { byId, leave, focusOut } = setup();
    focusOut(null);
    byId('b').focus();
    await Promise.resolve();
    expect(leave).not.toHaveBeenCalled();
  });

  it('runs once focus is outside after a focus change with no related target', async () => {
    const { byId, leave, focusOut } = setup();
    focusOut(null);
    byId('out').focus();
    expect(leave).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('runs when focus ends on no element', async () => {
    const { leave, focusOut } = setup();
    focusOut(null);
    (document.activeElement as HTMLElement).blur();
    await Promise.resolve();
    expect(leave).toHaveBeenCalledTimes(1);
  });
});
