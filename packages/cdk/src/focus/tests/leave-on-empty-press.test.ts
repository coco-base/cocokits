// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { leaveOnEmptyPress } from '../index';
import { mount, must } from './helpers';

afterEach(() => {
  // Ends the refusal of the last press, as its listeners are on the window.
  window.dispatchEvent(new MouseEvent('mouseup'));
  document.getSelection()?.removeAllRanges();
  document.body.replaceChildren();
  Reflect.deleteProperty(document, 'caretPositionFromPoint');
  Reflect.deleteProperty(document, 'caretRangeFromPoint');
  Reflect.deleteProperty(document, 'elementFromPoint');
});

/** jsdom places no caret: the test says where the browser would put it. */
function caretAt(node: Node | null): ReturnType<typeof vi.fn> {
  const read = vi.fn(() => (node ? { offsetNode: node, offset: 0 } : null));
  Object.defineProperty(document, 'caretPositionFromPoint', { configurable: true, value: read });
  return read;
}

/** jsdom has no layout: the test says what a tree shows at the pressed point. */
function shownAt(tree: Document | ShadowRoot, element: Element): void {
  Object.defineProperty(tree, 'elementFromPoint', { configurable: true, value: () => element });
}

/** Sends the event a browser sends before it places a caret. Returns whether the caret is refused. */
function caretRefused(target: Element): boolean {
  const event = new Event('selectstart', { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

function select(node: Node): void {
  const range = document.createRange();
  range.selectNodeContents(node);
  document.getSelection()?.removeAllRanges();
  document.getSelection()?.addRange(range);
}

interface Field {
  readonly segment: HTMLElement;
  readonly box: Element;
}

/** Presses the target. Returns whether the rule prevented the press. */
function pressBeside(target: Element, { segment, box }: Field, init: MouseEventInit = {}, prevented = false): boolean {
  const listener = (event: MouseEvent): void => {
    if (prevented) event.preventDefault();
    leaveOnEmptyPress(event, [segment], (node) => box.contains(node));
  };
  document.addEventListener('mousedown', listener, { once: true });
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true, ...init });
  target.dispatchEvent(event);
  return event.defaultPrevented && !prevented;
}

function setup() {
  const { byId } = mount(
    '<div id="box"><div id="one" contenteditable="true" tabindex="0">mm</div><span id="literal">/</span></div>' +
      '<p id="text">Some text</p><div id="empty"></div>',
  );
  const field: Field = { segment: byId('one'), box: byId('box') };
  const press = (target: Element, init?: MouseEventInit, prevented?: boolean): boolean =>
    pressBeside(target, field, init, prevented);
  return { byId, segment: field.segment, press };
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

/** A field in a shadow root of its own, with the caret of the press in its segment. */
function fieldInShadow(mode: ShadowRootMode) {
  const element = document.createElement('div');
  const root = element.attachShadow({ mode });
  root.innerHTML = '<div id="box"><div id="one" contenteditable="true">mm</div><i>/</i></div><p>Beside</p>';
  document.body.append(element);
  const field: Field = {
    segment: must(root.querySelector<HTMLElement>('#one')),
    box: must(root.querySelector('#box')),
  };
  caretAt(field.segment.firstChild);
  return { element, root, field };
}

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
    ['nothing', (): HTMLElement | null => null],
    ['the segment', (): HTMLElement => must(document.querySelector<HTMLElement>('#one'))],
    ['another control', (): HTMLElement => mount('<input id="other" />').byId('other')],
  ])('refuses the caret in a segment, not the press, while %s has the focus', (_name, find) => {
    const { byId, segment, press } = setup();
    find()?.focus();
    const before = document.activeElement;
    const read = caretAt(segment.firstChild);

    expect(press(byId('empty'), { clientX: 4, clientY: 8 })).toBe(false);
    expect(caretRefused(byId('empty'))).toBe(true);
    expect(document.activeElement).toBe(before);
    expect(read).toHaveBeenLastCalledWith(4, 8, { shadowRoots: [] });
  });

  it('refuses the caret of a press inside a focusable container', () => {
    const { segment, press } = setup();
    const { byId } = mount('<main tabindex="-1"><p id="a">area</p></main>');
    caretAt(segment.firstChild);

    expect(press(byId('a'))).toBe(false);
    expect(caretRefused(byId('a'))).toBe(true);
  });

  it('allows a caret that goes elsewhere', () => {
    const { byId, segment, press } = setup();
    segment.focus();
    caretAt(byId('text').firstChild);

    expect(press(byId('text'))).toBe(false);
    expect(caretRefused(byId('text'))).toBe(false);
    expect(document.activeElement).toBe(segment);
  });

  it('keeps the segments inert from the start of a text selection until the end of the press', () => {
    const { byId, segment, press } = setup();
    caretAt(byId('text').firstChild);

    expect(press(byId('text'))).toBe(false);
    // The focus of the press is not decided yet, and an inert segment would lose it.
    expect(segment.hasAttribute('inert')).toBe(false);
    expect(caretRefused(byId('text'))).toBe(false);
    expect(segment.hasAttribute('inert')).toBe(true);
    // Asked again: the release still knows that the attribute is its own.
    caretRefused(byId('text'));
    window.dispatchEvent(new MouseEvent('mouseup'));
    expect(segment.hasAttribute('inert')).toBe(false);
    caretRefused(byId('text'));
    expect(segment.hasAttribute('inert')).toBe(false);
  });

  it.each([
    { engine: 'WebKit', agent: 'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15', inert: false },
    { engine: 'Chromium', agent: 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36', inert: true },
    { engine: 'Firefox', agent: 'Gecko/20100101 Firefox/157.0', inert: true },
  ])('makes the segments inert during a selection in $engine: $inert', ({ agent, inert }) => {
    const { byId, segment, press } = setup();
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(`Mozilla/5.0 ${agent}`);
    caretAt(byId('text').firstChild);
    press(byId('text'));
    expect(caretRefused(byId('text'))).toBe(false);
    expect(segment.hasAttribute('inert')).toBe(inert);
    vi.restoreAllMocks();
  });

  it('keeps the segments inert while Shift and a press extend a selection over them', () => {
    const { byId, segment, press } = setup();
    select(byId('text'));
    caretAt(segment.firstChild);
    press(byId('empty'), { shiftKey: true });

    expect(caretRefused(byId('empty'))).toBe(false);
    expect(segment.hasAttribute('inert')).toBe(true);
  });

  it('leaves a segment inert that was inert before the press', () => {
    const { byId, segment, press } = setup();
    segment.setAttribute('inert', '');
    caretAt(byId('text').firstChild);
    press(byId('text'));
    caretRefused(byId('text'));
    window.dispatchEvent(new MouseEvent('mouseup'));

    expect(segment.hasAttribute('inert')).toBe(true);
  });

  it('allows a caret in a segment that is not editable', () => {
    const { byId, segment, press } = setup();
    segment.setAttribute('contenteditable', 'false');
    caretAt(segment.firstChild);

    expect(press(byId('empty'))).toBe(false);
    expect(caretRefused(byId('empty'))).toBe(false);
  });

  it('changes nothing in a browser that tells no caret position', () => {
    const { byId, segment, press } = setup();
    segment.focus();

    expect(press(byId('empty'))).toBe(false);
    expect(caretRefused(byId('empty'))).toBe(false);
    expect(document.activeElement).toBe(segment);
  });

  it('reads the caret range where there is no caret position', () => {
    const { byId, segment, press } = setup();
    Object.defineProperty(document, 'caretRangeFromPoint', {
      configurable: true,
      value: () => ({ startContainer: segment.firstChild }),
    });

    press(byId('empty'));

    expect(caretRefused(byId('empty'))).toBe(true);
  });

  it('asks for the caret inside the shadow roots around the field', () => {
    const outer = shadow('<div></div>');
    const inner = document.createElement('div');
    must(outer.root.querySelector('div')).append(inner);
    const root = inner.attachShadow({ mode: 'open' });
    root.innerHTML = '<div contenteditable="true" tabindex="0">mm</div>';
    const segment = must(root.querySelector<HTMLElement>('div'));
    const read = caretAt(segment.firstChild);

    pressBeside(document.body, { segment, box: segment });

    expect(read).toHaveBeenCalledWith(0, 0, { shadowRoots: [root, outer.root] });
    expect(caretRefused(document.body)).toBe(true);
  });

  it('refuses the caret in the shadow root around the field', () => {
    const { root, field } = fieldInShadow('open');

    expect(pressBeside(document.body, field)).toBe(false);
    expect(caretRefused(must(root.querySelector('p')))).toBe(true);
  });

  it('refuses the caret in the shadow root of the pressed element', () => {
    const { segment, press } = setup();
    const target = must(shadow('<p>area</p>').root.querySelector('p'));
    caretAt(segment.firstChild);

    expect(press(target)).toBe(false);
    expect(caretRefused(target)).toBe(true);
  });

  it.each([
    ['mouseup', (): Event => new MouseEvent('mouseup', { bubbles: true })],
    ['dragend', (): Event => new Event('dragend', { bubbles: true })],
    ['contextmenu', (): Event => new MouseEvent('contextmenu', { bubbles: true })],
    // After a lost `mouseup`: a new press, whose button is down, or a move with no button down.
    ['pointerdown', (): Event => new MouseEvent('pointerdown', { bubbles: true, buttons: 1 })],
    ['mousemove', (): Event => new MouseEvent('mousemove', { bubbles: true })],
    ['keydown', (): Event => new KeyboardEvent('keydown', { bubbles: true, key: 'a' })],
  ])('refuses every caret of the press until %s', (_name, create) => {
    const { byId, segment, press } = setup();
    const empty = byId('empty');
    caretAt(segment.firstChild);
    press(empty);

    expect([caretRefused(empty), caretRefused(empty)]).toEqual([true, true]);
    empty.dispatchEvent(create());
    expect(caretRefused(empty)).toBe(false);
  });

  // `buttons` tells which buttons are still down.
  it.each([
    ['a modifier key', (): Event => new KeyboardEvent('keydown', { key: 'Shift' })],
    ['a key that repeats', (): Event => new KeyboardEvent('keydown', { key: 'a', repeat: true })],
    ['the release of another button', (): Event => new MouseEvent('mouseup', { button: 2, buttons: 1 })],
    ['the menu of another button', (): Event => new MouseEvent('contextmenu', { button: 2, buttons: 1 })],
    ['a move of the drag', (): Event => new MouseEvent('mousemove', { buttons: 1 })],
  ])('goes on after %s while the button of the press is down', (_name, create) => {
    const { byId, segment, press } = setup();
    const empty = byId('empty');
    caretAt(segment.firstChild);
    press(empty, { buttons: 1 });
    window.dispatchEvent(create());
    expect(caretRefused(empty)).toBe(true);
    window.dispatchEvent(new MouseEvent('mouseup'));

    caretAt(byId('text').firstChild);
    press(empty, { buttons: 1 });
    caretRefused(empty);
    window.dispatchEvent(create());
    expect(segment.hasAttribute('inert')).toBe(true);
    window.dispatchEvent(new MouseEvent('mouseup'));
    expect(segment.hasAttribute('inert')).toBe(false);
  });

  it.each([
    { button: 0, selected: 'text', left: '' },
    { button: 1, selected: 'text', left: 'Some text' },
    { button: 2, selected: 'text', left: 'Some text' },
    { button: 0, selected: 'one', left: '' },
    { button: 1, selected: 'one', left: '' },
    { button: 2, selected: 'one', left: '' },
  ])('leaves "$left" selected after button $button when #$selected was selected', ({ button, selected, left }) => {
    const { byId, segment, press } = setup();
    select(byId(selected));
    caretAt(segment.firstChild);
    press(byId('empty'), { button });

    expect(caretRefused(byId('empty'))).toBe(true);
    expect(document.getSelection()?.toString()).toBe(left);
  });

  it.each([
    { name: 'the page text', selected: 'text', focused: false, refused: false },
    { name: 'the text of a segment', selected: 'one', focused: false, refused: true },
    { name: 'the page text while another control has the focus', selected: 'text', focused: true, refused: true },
  ])('refuses the caret of Shift and a press with a selection in $name: $refused', (row) => {
    const { byId, segment, press } = setup();
    const other = mount('<input id="other" />').byId('other');
    if (row.focused) other.focus();
    select(byId(row.selected));
    caretAt(segment.firstChild);
    press(byId('empty'), { shiftKey: true });

    expect(caretRefused(byId('empty'))).toBe(row.refused);
  });

  it('leaves a prevented press alone', () => {
    const { byId, segment, press } = setup();
    segment.focus();
    const read = caretAt(segment.firstChild);

    press(byId('empty'), {}, true);

    expect(caretRefused(byId('empty'))).toBe(false);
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
    expect(caretRefused(target)).toBe(false);
    expect(segment.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(segment);
  });

  it.each([
    { part: 'the field', selector: 'i', refused: false },
    { part: 'the area beside the field', selector: 'p', refused: true },
  ])('refuses the caret of a press on $part in a closed shadow root: $refused', ({ selector, refused }) => {
    const { element, root, field } = fieldInShadow('closed');
    const pressed = must(root.querySelector(selector));
    shownAt(root, pressed);

    expect(pressBeside(element, field)).toBe(false);
    expect(caretRefused(pressed)).toBe(refused);
  });
});

describe('leaveOnEmptyPress on a custom element that shows no shadow root', () => {
  customElements.define('x-light', class extends HTMLElement {});

  /** The element with `id="a"` is pressed, and the caret of the press is in the segment. */
  function setupPressed(markup: string) {
    const field = setup();
    const target = mount(markup).byId('a');
    caretAt(field.segment.firstChild);
    shownAt(document, target);
    return { ...field, target };
  }

  it('prevents the press and gives the focus to the focusable element around it', () => {
    const { byId, press, segment, target } = setupPressed('<main tabindex="-1"><x-light id="a">area</x-light></main>');
    segment.focus();
    select(byId('text'));

    expect(press(target)).toBe(true);
    expect(document.activeElement).toBe(target.parentElement);
    expect(document.getSelection()?.toString()).toBe('');
  });

  it.each([
    ['a segment', (): HTMLElement => must(document.querySelector<HTMLElement>('#one'))],
    ['another control', (): HTMLElement => mount('<input id="other" />').byId('other')],
  ])('prevents the press and takes the focus from %s when nothing around takes it', (_name, find) => {
    const { press, target } = setupPressed('<x-light id="a">area</x-light>');
    find().focus();

    expect(press(target)).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    ['is draggable', '<x-light id="a" draggable="true">area</x-light>'],
    ['is in a draggable element', '<div draggable="true"><x-light id="a">area</x-light></div>'],
    ['has text that cannot be selected', '<x-light id="a" style="user-select: none">area</x-light>'],
    ['is not registered', '<x-unknown id="a">area</x-unknown>'],
  ])('refuses the caret, not the press, when the element %s', (_name, markup) => {
    const { press, segment, target } = setupPressed(markup);
    segment.focus();

    expect(press(target)).toBe(false);
    expect(caretRefused(target)).toBe(true);
    expect(document.activeElement).toBe(segment);
  });

  it('refuses the caret, not the press, when the element has an open shadow root', () => {
    const { press, target } = setupPressed('<x-light id="a">area</x-light>');
    target.attachShadow({ mode: 'open' });

    expect(press(target)).toBe(false);
    expect(caretRefused(target)).toBe(true);
  });
});
