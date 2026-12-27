// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { focusOnPress } from '../index';
import { mount, must } from './helpers';

afterEach(() => {
  document.body.replaceChildren();
});

function setup(extra = '', editable = true) {
  const segment = editable ? 'contenteditable="true" tabindex="0"' : '';
  const { byId } = mount(
    `<div id="root"><span id="first">dd</span><span id="one" ${segment}>mm</span><i id="literal">/</i>` +
      `<span id="two" ${segment}>yyyy</span>${extra}</div><button id="outside">out</button>`,
  );
  const root = byId('root');
  // The first one cannot take the focus.
  const segments = [byId('first'), byId('one'), byId('two')];
  /** Presses the target. Returns whether the rule prevented the press. */
  const press = (target: Element, { given = segments, prevented = false, listenOn = root } = {}): boolean => {
    listenOn.addEventListener(
      'mousedown',
      (event) => {
        if (prevented) event.preventDefault();
        focusOnPress(event, root, given);
      },
      { once: true },
    );
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true });
    target.dispatchEvent(event);
    return event.defaultPrevented && !prevented;
  };
  return { byId, root, press };
}

describe('focusOnPress on a button', () => {
  it.each([
    ['a button', '<button id="a">Open</button>'],
    ['an element with the role button', '<span id="a" role="button" tabindex="0">Open</span>'],
    ['an element with the role combobox', '<div id="a" role="combobox" tabindex="0">Open</div>'],
  ])('focuses %s without the focus look', (_name, markup) => {
    const { byId, press } = setup(markup);
    const focus = vi.spyOn(byId('a'), 'focus');

    expect(press(byId('a'))).toBe(true);
    expect(document.activeElement).toBe(byId('a'));
    expect(focus.mock.calls).toEqual([[{ preventScroll: true, focusVisible: false }]]);
  });

  it('focuses the button around an icon with a shadow root', () => {
    const { byId, press } = setup('<button id="a"><span id="icon"></span></button>');
    const root = byId('icon').attachShadow({ mode: 'open' });
    root.innerHTML = '<svg></svg>';

    expect(press(must(root.querySelector('svg')))).toBe(true);
    expect(document.activeElement).toBe(byId('a'));
  });

  it('leaves a button outside the root alone', () => {
    const { byId, press } = setup();

    expect(press(byId('outside'), { listenOn: document.body })).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('focusOnPress on the box', () => {
  it.each(['root', 'literal'])('focuses the first focusable segment for a press on #%s', (id) => {
    const { byId, press } = setup();
    byId('two').focus();
    const focus = vi.spyOn(byId('one'), 'focus');

    expect(press(byId(id))).toBe(true);
    expect(document.activeElement).toBe(byId('one'));
    // Without the option a browser shows no focus on a read-only segment after a press.
    expect(focus.mock.calls).toEqual([[{ preventScroll: true, focusVisible: true }]]);
  });

  it('leaves a press alone when no segment can take the focus', () => {
    const { byId, press } = setup('', false);

    expect(press(byId('literal'))).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('keeps a focus that is inside when no segments are given', () => {
    const { byId, press } = setup();
    byId('two').focus();

    expect(press(byId('literal'), { given: [] })).toBe(true);
    expect(document.activeElement).toBe(byId('two'));
  });

  it('leaves the press alone when no segments are given and the focus is outside', () => {
    const { byId, press } = setup();
    byId('outside').focus();

    expect(press(byId('literal'), { given: [] })).toBe(false);
    expect(document.activeElement).toBe(byId('outside'));
  });
});

describe('focusOnPress on a segment that is not editable', () => {
  it.each([
    [
      'without contenteditable',
      (segment: Element): void => {
        segment.removeAttribute('contenteditable');
      },
    ],
    [
      'with contenteditable="false"',
      (segment: Element): void => {
        segment.setAttribute('contenteditable', 'false');
      },
    ],
    [
      'in a draggable element',
      (segment: Element): void => {
        segment.removeAttribute('contenteditable');
        must(segment.parentElement).setAttribute('draggable', 'true');
      },
    ],
  ])('shows the focus and leaves the press, so its text can be selected: %s', (_name, lock) => {
    const { byId, press } = setup();
    lock(byId('two'));
    const focus = vi.spyOn(byId('two'), 'focus');

    expect(press(byId('two'))).toBe(false);
    expect(document.activeElement).toBe(byId('two'));
    expect(focus.mock.calls).toEqual([[{ preventScroll: true, focusVisible: true }]]);
  });

  it('leaves a prevented press alone', () => {
    const { byId, press } = setup();
    byId('two').removeAttribute('contenteditable');

    press(byId('two'), { prevented: true });

    expect(document.activeElement).toBe(document.body);
  });
});

describe('focusOnPress leaves the press to the browser', () => {
  it.each([
    ['an editable segment', '', 'two'],
    ['a disabled button', '<button id="a" disabled>Open</button>', 'a'],
    ['a link', '<a id="a" href="#x">Help</a>', 'a'],
    ['an input', '<input id="a" />', 'a'],
    ['an input with the role combobox', '<input id="a" role="combobox" />', 'a'],
    ['a button in a draggable element', '<span draggable="true"><button id="a">Open</button></span>', 'a'],
    ['text in a draggable element', '<span id="a" draggable="true">Move</span>', 'a'],
  ])('on %s', (_name, markup, id) => {
    const { byId, press } = setup(markup);

    expect(press(byId(id))).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('when the root is in a draggable element', () => {
    const { byId, root, press } = setup();
    must(root.parentElement).setAttribute('draggable', 'true');

    expect(press(byId('literal'))).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it.each(['a', 'literal'])('when the press on #%s was prevented', (id) => {
    const { byId, press } = setup('<button id="a">Open</button>');

    press(byId(id), { prevented: true });

    expect(document.activeElement).toBe(document.body);
  });
});
