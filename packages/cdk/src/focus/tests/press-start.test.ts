// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackPressStart } from '../index';
import { mount } from './helpers';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

/** A box with the rule on it. `clicks` has what the rule said about each click that reached the box. */
function setup() {
  const { byId } = mount(
    '<main tabindex="-1"><div id="box"><i id="prefix">P</i><span id="one" tabindex="0"><b id="text">mm</b></span></div></main>' +
      '<p id="outside">out</p>',
  );
  const box = byId('box');
  const clicks: boolean[] = [];
  const beganOnFocusable = trackPressStart();
  box.addEventListener('mousedown', (event) => beganOnFocusable(event, box));
  box.addEventListener('click', (event) => clicks.push(beganOnFocusable(event, box)));
  const send = (type: string, id: string): void => {
    byId(id).dispatchEvent(new MouseEvent(type, { bubbles: true, composed: true }));
  };
  return { box, clicks, send };
}

describe('trackPressStart', () => {
  it.each([
    ['a focusable element', 'one', true],
    ['the content of a focusable element', 'text', true],
    ['other content of the box, also inside a focusable page', 'prefix', false],
    ['the box itself', 'box', false],
  ])('says for the click of a press that began on %s (#%s): %s', (_name, id, began) => {
    const { clicks, send } = setup();
    send('mousedown', id);
    send('mouseup', 'box');
    send('click', 'box');
    expect(clicks).toEqual([began]);
  });

  it('counts only the click of that press', () => {
    const { box, clicks, send } = setup();
    send('mousedown', 'one');
    send('mouseup', 'box');
    send('click', 'box');
    box.click();
    expect(clicks).toEqual([true, false]);
  });

  it('forgets a press that was released outside the box', () => {
    const { box, clicks, send } = setup();
    send('mousedown', 'one');
    send('mouseup', 'outside');
    vi.runAllTimers();
    box.click();
    expect(clicks).toEqual([false]);
  });
});
