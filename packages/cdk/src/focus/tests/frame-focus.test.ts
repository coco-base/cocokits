// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureFocusReturn, closeNativeDialog, moveFocusInFrame } from '../index';
import { must } from './helpers';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** Who has the focus of the browser window: jsdom does not follow it from one document to the other. */
function setFocused(...docs: readonly Document[]): void {
  for (const doc of all(document)) vi.spyOn(doc, 'hasFocus').mockReturnValue(docs.includes(doc));
}

function all(doc: Document): Document[] {
  return [doc, ...Array.from(doc.querySelectorAll('iframe')).flatMap((frame) => all(must(frame.contentDocument)))];
}

/** A frame with a trigger and an open dialog, in the body of a document. */
function mountFrame(outer: Document = document): { frame: HTMLIFrameElement; inner: Document; trigger: HTMLElement } {
  const frame = outer.createElement('iframe');
  outer.body.append(frame);
  const inner = must(frame.contentDocument);
  inner.body.innerHTML = '<button id="t">t</button><div id="c"><button id="in">in</button></div>';
  return { frame, inner, trigger: must(inner.getElementById('t')) };
}

function mountPage(): ReturnType<typeof mountFrame> & { around: HTMLElement } {
  const around = document.createElement('button');
  document.body.append(around);
  return { around, ...mountFrame() };
}

function returnTo(inner: Document, trigger: HTMLElement): ReturnType<typeof captureFocusReturn> {
  return captureFocusReturn({ getTrigger: () => trigger, getContent: () => inner.getElementById('c') });
}

/** The parent of the frame is of another origin: reading its document throws. */
function hideParent(inner: Document): void {
  const view = must(inner.defaultView);
  const parent = {
    get document(): Document {
      throw new DOMException('Blocked a frame with origin', 'SecurityError');
    },
  };
  Object.assign(parent, { parent });
  Object.defineProperty(view, 'parent', { configurable: true, value: parent });
}

const nextFrame = (doc: Document): Promise<unknown> =>
  new Promise((resolve) => must(doc.defaultView).requestAnimationFrame(resolve));

describe('the return of focus in a frame', () => {
  it('leaves the focus on a control of the page around the frame', () => {
    const { around, inner, trigger } = mountPage();
    around.focus();
    setFocused(document);
    returnTo(inner, trigger).restore();
    expect(inner.activeElement).not.toBe(trigger);
    expect(document.activeElement).toBe(around);
  });

  it('leaves the focus in the page when it still names the frame as its active element (a press in Firefox)', () => {
    const { frame, inner, trigger } = mountPage();
    frame.focus();
    setFocused(document);
    returnTo(inner, trigger).restore();
    expect(inner.activeElement).not.toBe(trigger);
  });

  it('focuses the trigger when the frame has the focus', () => {
    const { frame, inner, trigger } = mountPage();
    frame.focus();
    setFocused(document, inner);
    returnTo(inner, trigger).restore();
    expect(inner.activeElement).toBe(trigger);
  });

  it('focuses the trigger when the window is in the background and the frame had the focus', () => {
    const { frame, inner, trigger } = mountPage();
    frame.focus();
    setFocused();
    returnTo(inner, trigger).restore();
    expect(inner.activeElement).toBe(trigger);
  });

  it('leaves the focus in the page when the window is in the background', () => {
    const { around, inner, trigger } = mountPage();
    around.focus();
    setFocused();
    returnTo(inner, trigger).restore();
    expect(inner.activeElement).not.toBe(trigger);
  });

  it('finds the frame in a shadow root of the page', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({ mode: 'open' });
    const { frame, inner, trigger } = mountFrame();
    root.append(frame);
    const moved = must(frame.contentDocument);
    moved.body.append(...inner.body.childNodes);
    const own = moved.getElementById('t') ?? trigger;
    frame.focus();
    returnTo(moved, own).restore();
    expect(moved.activeElement).toBe(own);
  });

  it('looks through a frame inside a frame', () => {
    const { around, frame, inner } = mountPage();
    const deep = mountFrame(inner);
    deep.frame.focus();
    around.focus();
    setFocused(document);
    returnTo(deep.inner, deep.trigger).restore();
    expect(deep.inner.activeElement).not.toBe(deep.trigger);
    frame.focus();
    deep.frame.focus();
    setFocused();
    returnTo(deep.inner, deep.trigger).restore();
    expect(deep.inner.activeElement).toBe(deep.trigger);
  });

  it('focuses the trigger in a window that is no frame and has no focus', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    setFocused();
    captureFocusReturn({ getTrigger: () => trigger }).restore();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('the return of focus in a frame of another origin', () => {
  it('focuses the trigger when the frame has the focus', () => {
    const { inner, trigger } = mountPage();
    hideParent(inner);
    setFocused(document, inner);
    returnTo(inner, trigger).restore();
    expect(inner.activeElement).toBe(trigger);
  });

  it('waits until the frame gets the focus, also after destroy()', async () => {
    const { inner, trigger } = mountPage();
    hideParent(inner);
    setFocused();
    const back = returnTo(inner, trigger);
    back.restore();
    back.destroy();
    expect(inner.activeElement).not.toBe(trigger);
    const focus = vi.spyOn(trigger, 'focus');
    setFocused(document, inner);
    must(inner.defaultView).dispatchEvent(new FocusEvent('focus'));
    await nextFrame(inner);
    expect(inner.activeElement).toBe(trigger);
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });

  it('runs when only the document gets the focus (a Tab into the frame in Firefox)', async () => {
    const { inner, trigger } = mountPage();
    hideParent(inner);
    setFocused();
    returnTo(inner, trigger).restore();
    setFocused(document, inner);
    inner.dispatchEvent(new FocusEvent('focus'));
    await nextFrame(inner);
    expect(inner.activeElement).toBe(trigger);
  });

  it('leaves the element that Tab reached in the frame', async () => {
    const { inner, trigger } = mountPage();
    hideParent(inner);
    inner.body.insertAdjacentHTML('afterbegin', '<button id="first">first</button>');
    setFocused();
    returnTo(inner, trigger).restore();
    setFocused(document, inner);
    must(inner.defaultView).dispatchEvent(new FocusEvent('focus'));
    must(inner.getElementById('first')).focus();
    await nextFrame(inner);
    expect(inner.activeElement).toBe(inner.getElementById('first'));
  });

  it('gives up when the user comes back with a press', async () => {
    const { inner, trigger } = mountPage();
    hideParent(inner);
    setFocused();
    returnTo(inner, trigger).restore();
    setFocused(document, inner);
    must(inner.defaultView).dispatchEvent(new FocusEvent('focus'));
    inner.dispatchEvent(new Event('pointerdown'));
    await nextFrame(inner);
    expect(inner.activeElement).not.toBe(trigger);
  });

  it('leaves the focus in an overlay that opens again before the return ran', async () => {
    const { inner, trigger } = mountPage();
    hideParent(inner);
    // Content that stays in the document: its element is the active one before and after.
    must(inner.getElementById('in')).focus();
    setFocused();
    returnTo(inner, trigger).restore();
    returnTo(inner, trigger);
    setFocused(document, inner);
    must(inner.defaultView).dispatchEvent(new FocusEvent('focus'));
    await nextFrame(inner);
    expect(inner.activeElement).toBe(inner.getElementById('in'));
  });

  it('keeps only the last move', async () => {
    const { inner } = mountPage();
    hideParent(inner);
    setFocused();
    const first = vi.fn();
    const last = vi.fn();
    moveFocusInFrame(inner.body, first);
    moveFocusInFrame(inner.body, last);
    setFocused(document, inner);
    must(inner.defaultView).dispatchEvent(new FocusEvent('focus'));
    await nextFrame(inner);
    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledOnce();
  });
});

describe('moveFocusInFrame', () => {
  it('focuses the element, and does nothing without one', () => {
    const button = document.createElement('button');
    document.body.append(button);
    moveFocusInFrame(button);
    expect(document.activeElement).toBe(button);
    moveFocusInFrame(null);
    expect(document.activeElement).toBe(button);
  });
});

describe('closeNativeDialog', () => {
  /** jsdom has no `close()`; this one records whether the browser could focus an element of the page. */
  function mountDialog(doc: Document): { dialog: HTMLDialogElement; inertAtClose: boolean[] } {
    const dialog = doc.createElement('dialog');
    doc.body.append(dialog);
    const inertAtClose: boolean[] = [];
    dialog.close = () => inertAtClose.push(doc.body.hasAttribute('inert'));
    return { dialog, inertAtClose };
  }

  it.each(['the page around the frame', 'the frame'])(
    'keeps the browser from focusing while the focus is in %s',
    (where) => {
      const { around, inner } = mountPage();
      around.focus();
      setFocused(document, ...(where === 'the frame' ? [inner] : []));
      const { dialog, inertAtClose } = mountDialog(inner);
      closeNativeDialog(dialog);
      expect(inertAtClose).toEqual([true]);
      expect(inner.body.hasAttribute('inert')).toBe(false);
    },
  );

  it('keeps the inert body of the author', () => {
    const { around, inner } = mountPage();
    around.focus();
    setFocused(document);
    inner.body.setAttribute('inert', '');
    closeNativeDialog(mountDialog(inner).dialog);
    expect(inner.body.hasAttribute('inert')).toBe(true);
  });

  it('keeps the browser from focusing in the modal dialog below, which an inert page does not block', () => {
    const { around, inner } = mountPage();
    around.focus();
    setFocused(document);
    const below = inner.createElement('dialog');
    below.setAttribute('open', '');
    // jsdom has no top layer.
    vi.spyOn(below, 'matches').mockImplementation((selector: string) => selector === ':modal');
    inner.body.append(below);
    const { dialog } = mountDialog(inner);
    let inertAtClose = false;
    dialog.close = () => {
      inertAtClose = below.hasAttribute('inert');
    };
    closeNativeDialog(dialog);
    expect(inertAtClose).toBe(true);
    expect(below.hasAttribute('inert')).toBe(false);
  });
});
