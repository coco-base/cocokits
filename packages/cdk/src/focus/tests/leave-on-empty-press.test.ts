// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { leaveOnEmptyPress } from '../index';
import { mount, must } from './helpers';

afterEach(() => {
  document.body.replaceChildren();
  Reflect.deleteProperty(document, 'caretPositionFromPoint');
  Reflect.deleteProperty(document, 'caretRangeFromPoint');
});

/** jsdom places no caret: the test says where the browser would put it. */
function caretAt(node: Node | null): ReturnType<typeof vi.fn> {
  const read = vi.fn(() => (node ? { offsetNode: node, offset: 0 } : null));
  Object.defineProperty(document, 'caretPositionFromPoint', { configurable: true, value: read });
  return read;
}

function setup() {
  const { host, byId } = mount(
    '<div id="box"><div id="one" contenteditable="true" tabindex="0">mm</div><span id="literal">/</span></div>' +
      '<p id="text">Some text</p><div id="empty"></div>',
  );
  const segment = byId('one');
  const box = byId('box');
  const press = (target: Element, init: MouseEventInit = {}, prevented = false): boolean => {
    const listener = (event: MouseEvent): void => {
      if (prevented) event.preventDefault();
      leaveOnEmptyPress(event, [segment], (node) => box.contains(node));
    };
    document.addEventListener('mousedown', listener, { once: true });
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true, ...init });
    target.dispatchEvent(event);
    return event.defaultPrevented && !prevented;
  };
  return { host, byId, segment, box, press };
}

/** A shadow root on a new element in the body. */
function shadow(markup: string, light = ''): { element: HTMLElement; root: ShadowRoot } {
  const element = document.createElement('div');
  element.innerHTML = light;
  const root = element.attachShadow({ mode: 'open' });
  root.innerHTML = markup;
  document.body.append(element);
  return { element, root };
}

const takesFocus: [string, () => Element][] = [
  ['a button', () => mount('<button id="a">a</button>').byId('a')],
  ['a div with a bare contenteditable', () => mount('<div id="a" contenteditable></div>').byId('a')],
  ['a plaintext-only editor', () => mount('<div id="a" contenteditable="plaintext-only"></div>').byId('a')],
  ['an iframe', () => mount('<iframe id="a"></iframe>').byId('a')],
  ['a video with controls', () => mount('<video id="a" controls></video>').byId('a')],
  ['text inside an editor', () => mount('<div contenteditable><b id="a">bold</b></div>').byId('a')],
  ['a control in an open shadow root', () => must(shadow('<button>in</button>').root.querySelector('button'))],
  [
    'a slotted label of a control',
    () => must(shadow('<button><slot></slot></button>', '<span>label</span>').element.querySelector('span')),
  ],
];

describe('leaveOnEmptyPress', () => {
  it.each(takesFocus)('leaves the press on %s to the browser', (_name, create) => {
    const { segment, press } = setup();
    const target = create();
    segment.focus();
    caretAt(segment.firstChild);

    expect(press(target)).toBe(false);
    expect(document.activeElement).toBe(segment);
  });

  it.each([
    ['page text', (): Element => must(document.querySelector('#text'))],
    ['a disabled button', (): Element => mount('<button id="a" disabled>a</button>').byId('a')],
  ])('keeps the default of a press on %s and leaves the segment', (_name, find) => {
    const { segment, press } = setup();
    const target = find();
    segment.focus();
    caretAt(target.firstChild);

    expect(press(target)).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('keeps the default of a press on a draggable element, wherever the caret would go', () => {
    const { segment, press } = setup();
    const { byId } = mount('<div draggable="true"><span id="a">card</span></div>');
    segment.focus();
    caretAt(segment.firstChild);

    expect(press(byId('a'))).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('prevents a press whose caret would go into a segment, with and without a focused segment', () => {
    const { byId, segment, press } = setup();
    segment.focus();
    const read = caretAt(segment.firstChild);

    expect(press(byId('empty'), { clientX: 4, clientY: 8 })).toBe(true);
    expect(document.activeElement).toBe(document.body);
    expect(press(byId('empty'), { clientX: 4, clientY: 8 })).toBe(true);
    expect(document.activeElement).toBe(document.body);
    expect(read).toHaveBeenLastCalledWith(4, 8, { shadowRoots: [] });
  });

  it('keeps the default on empty area when the caret goes elsewhere, and leaves the segment', () => {
    const { byId, segment, press } = setup();
    segment.focus();
    caretAt(byId('empty'));

    expect(press(byId('empty'))).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('keeps the default in a browser that tells no caret position', () => {
    const { byId, segment, press } = setup();
    segment.focus();

    expect(press(byId('empty'))).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('reads the caret range where there is no caret position', () => {
    const { byId, segment, press } = setup();
    Object.defineProperty(document, 'caretRangeFromPoint', {
      configurable: true,
      value: () => ({ startContainer: segment.firstChild }),
    });

    expect(press(byId('empty'))).toBe(true);
  });

  it('asks for the caret inside the shadow roots around the field', () => {
    const outer = shadow('<div></div>');
    const inner = document.createElement('div');
    must(outer.root.querySelector('div')).append(inner);
    const root = inner.attachShadow({ mode: 'open' });
    root.innerHTML = '<div contenteditable="true" tabindex="0">mm</div>';
    const segment = must(root.querySelector<HTMLElement>('div'));
    const read = caretAt(segment.firstChild);
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    const listener = (e: MouseEvent): void => {
      leaveOnEmptyPress(e, [segment], () => false);
    };
    document.body.addEventListener('mousedown', listener, { once: true });

    document.body.dispatchEvent(event);

    expect(read).toHaveBeenCalledWith(0, 0, { shadowRoots: [root, outer.root] });
    expect(event.defaultPrevented).toBe(true);
  });

  it('changes nothing on a press on a scrollbar', () => {
    const { byId, segment, press } = setup();
    const scroller = byId('empty');
    Object.defineProperties(scroller, {
      offsetWidth: { value: 115 },
      clientWidth: { value: 100 },
      offsetHeight: { value: 100 },
      clientHeight: { value: 100 },
    });
    scroller.getBoundingClientRect = () => new DOMRect(0, 0, 115, 100);
    segment.focus();
    caretAt(segment.firstChild);

    expect(press(scroller, { clientX: 108, clientY: 50 })).toBe(false);
    expect(document.activeElement).toBe(segment);
  });

  it('leaves a prevented press alone', () => {
    const { byId, segment, press } = setup();
    segment.focus();
    const read = caretAt(segment.firstChild);

    press(byId('empty'), {}, true);

    expect(document.activeElement).toBe(segment);
    expect(read).not.toHaveBeenCalled();
  });

  it.each([
    ['a part of the field', (): Element => must(document.querySelector('#literal'))],
    [
      'the shadow content of an element inside the field',
      (): Element => {
        const { element, root } = shadow('<b>icon</b>');
        must(document.querySelector('#box')).append(element);
        return must(root.querySelector('b'));
      },
    ],
  ])('leaves a press on %s alone', (_name, find) => {
    const { segment, press } = setup();
    const target = find();
    segment.focus();
    caretAt(segment.firstChild);

    expect(press(target)).toBe(false);
    expect(document.activeElement).toBe(segment);
  });
});
