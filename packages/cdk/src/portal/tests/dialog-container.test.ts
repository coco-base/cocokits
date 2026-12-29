// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ModeCollection } from '@cocokits/shared';
import { captureFocusReturn, showModalDialog } from '../../focus';
import { createPortalHost, resolveOverlayContainer, type OverlayDialog, type PortalHost } from '../index';

/** The order in which dialogs were shown with `showModal()`. */
let shown: string[] = [];
let hosts: PortalHost[] = [];

beforeEach(() => {
  shown = [];
  hosts = [];
  // jsdom has no top layer: `showModal()` marks the dialog, and `:modal` matches the mark.
  const real = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    if (selector === ':popover-open') return this.hasAttribute('data-shown');
    return real.call(this, selector);
  });
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
    shown.push(this.id);
    this.querySelector('button')?.focus();
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    // The platform queues this event.
    setTimeout(() => this.dispatchEvent(new Event('close')), 0);
  };
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.setAttribute('data-shown', '');
  };
  HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
    this.removeAttribute('data-shown');
  };
});

afterEach(() => {
  hosts.forEach((host) => {
    host.destroy();
  });
  vi.restoreAllMocks();
  for (const name of ['showModal', 'close']) Reflect.deleteProperty(HTMLDialogElement.prototype, name);
  Reflect.deleteProperty(document, 'fullscreenElement');
  document.body.innerHTML = '';
});

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

function byId(id: string, root: Document | ShadowRoot = document): HTMLElement {
  const element = root.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element;
}

function mount(markup: string): void {
  document.body.insertAdjacentHTML('beforeend', markup);
}

/** A shadow root on `#wc` that holds the trigger `#t`. */
function shadowTrigger(): { root: ShadowRoot; trigger: HTMLElement } {
  const root = byId('wc').attachShadow({ mode: 'open' });
  root.innerHTML = '<button id="t">t</button>';
  return { root, trigger: byId('t', root) };
}

function setFullscreen(element: Element | null): void {
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: element });
}

const containerId = (trigger: Element, dialog?: OverlayDialog): string => {
  const container = resolveOverlayContainer(trigger, dialog);
  return container === document.body ? 'body' : container instanceof ShadowRoot ? 'shadow' : container.id;
};

describe('resolveOverlayContainer for a modal dialog', () => {
  it.each([
    ['no dialog', '<button id="t">t</button>'],
    ['one modal dialog', '<dialog open data-modal><button id="t">t</button></dialog>'],
    [
      'three deep',
      '<dialog open data-modal><dialog open data-modal><dialog open data-modal><button id="t">t</button></dialog></dialog></dialog>',
    ],
    ['a dialog that is not modal', '<dialog open><button id="t">t</button></dialog>'],
    ['a closed dialog', '<dialog><button id="t">t</button></dialog>'],
  ])('is the body with %s around the trigger', (_name, markup) => {
    mount(markup);
    expect(containerId(byId('t'), 'modal')).toBe('body');
  });

  it('is not the fullscreen element: the browser draws a new modal dialog above it', () => {
    mount('<section id="fs"><button id="t">t</button></section>');
    setFullscreen(byId('fs'));
    expect(containerId(byId('t'), 'modal')).toBe('body');
  });

  it('is the shadow root when the outermost dialog is in it', () => {
    mount('<div id="wc"></div>');
    const { root, trigger } = shadowTrigger();
    expect(resolveOverlayContainer(trigger, 'modal')).toBe(root);
    const dialog = document.createElement('dialog');
    root.append(dialog);
    dialog.append(trigger);
    expect(resolveOverlayContainer(trigger, 'modal')).toBe(root);
  });

  it.each([
    ['modal', '<dialog open data-modal><div id="wc"></div></dialog>'],
    ['closed', '<dialog><div id="wc"></div></dialog>'],
    ['not modal', '<dialog open><div id="wc"></div></dialog>'],
  ])('leaves the shadow root of a trigger inside a dialog that is %s', (_name, markup) => {
    mount(markup);
    expect(containerId(shadowTrigger().trigger, 'modal')).toBe('body');
  });

  it('is the body when the trigger or its shadow root left the document', () => {
    mount('<dialog id="a" open><button id="t">t</button></dialog><div id="wc"></div>');
    const trigger = byId('t');
    byId('a').remove();
    expect(containerId(trigger, 'modal')).toBe('body');
    const inShadow = shadowTrigger().trigger;
    byId('wc').remove();
    expect(containerId(inShadow, 'modal')).toBe('body');
  });
});

describe('resolveOverlayContainer for a dialog that is not modal', () => {
  const MODAL = 'open data-modal data-state="open"';
  const CLOSING = 'open data-modal data-state="closed"';

  it.each([
    ['the open modal dialog around the trigger', `<dialog id="a" ${MODAL}><button id="t">t</button></dialog>`, 'a'],
    [
      'the next one around it when the closest one is closing',
      `<dialog id="a" ${MODAL}><dialog id="b" ${CLOSING}><button id="t">t</button></dialog></dialog>`,
      'a',
    ],
    [
      'the newest open one when the one around it is closing',
      `<dialog id="a" ${MODAL}></dialog><dialog id="b" ${MODAL}></dialog><dialog id="c" ${CLOSING}><button id="t">t</button></dialog>`,
      'b',
    ],
    ['the newest open one when none is around it', `<button id="t">t</button><dialog id="a" ${MODAL}></dialog>`, 'a'],
    ['the body when all are closing', `<dialog id="a" ${CLOSING}><button id="t">t</button></dialog>`, 'body'],
    ['the body with no dialog', '<button id="t">t</button>', 'body'],
  ])('is %s', (_name, markup, expected) => {
    mount(markup);
    expect(containerId(byId('t'), 'non-modal')).toBe(expected);
  });

  it('is an open modal dialog when the trigger is gone or is the body', () => {
    mount(`<button id="t">t</button><dialog id="a" ${MODAL}></dialog>`);
    const trigger = byId('t');
    trigger.remove();
    expect(containerId(trigger, 'non-modal')).toBe('a');
    expect(containerId(document.body, 'non-modal')).toBe('a');
  });

  it('is the fullscreen element first', () => {
    mount(`<section id="fs"></section><dialog id="a" ${MODAL}><button id="t">t</button></dialog>`);
    setFullscreen(byId('fs'));
    expect(containerId(byId('t'), 'non-modal')).toBe('fs');
  });
});

describe('resolveOverlayContainer for another overlay', () => {
  it('stays in a closing modal dialog, and counts a shadow root that left the document as the body', () => {
    mount('<dialog id="a" open data-modal data-state="closed"><button id="t">t</button></dialog><div id="wc"></div>');
    expect(containerId(byId('t'))).toBe('a');
    byId('a').remove();
    const { trigger } = shadowTrigger();
    expect(containerId(trigger)).toBe('shadow');
    byId('wc').remove();
    expect(containerId(trigger)).toBe('body');
  });
});

/** Opens a dialog in a host, as an adapter does. */
function open(id: string, trigger: Element, dialog: OverlayDialog | null = 'modal', modes = false): PortalHost {
  const collections: ModeCollection[] = [{ name: 'mode', attrName: 'mode', modes: [], defaultMode: '' }];
  const host = createPortalHost({
    getTrigger: () => trigger,
    getDirection: () => 'ltr',
    dialog: dialog ?? undefined,
    ...(modes ? { modeCollections: collections } : {}),
  });
  hosts.push(host);
  host.element.innerHTML = `<dialog id="${id}"><button id="${id}1">x</button></dialog>`;
  // jsdom does not focus inside an element with `popover`, because it never shows one.
  const element = byId(id) as HTMLDialogElement;
  if (dialog === 'modal') showModalDialog(element);
  else element.setAttribute('open', '');
  return host;
}

describe('a modal dialog when an element goes fullscreen', () => {
  const change = (element: Element | null, name = 'fullscreenchange'): void => {
    setFullscreen(element);
    shown = [];
    document.dispatchEvent(new Event(name));
  };

  it('shows the dialogs again in their order, without a move and without a close event', async () => {
    mount('<button id="t">t</button><section id="fs"></section>');
    const closed = vi.fn();
    const a = open('a', byId('t'));
    const b = open('b', byId('a1'));
    byId('a').addEventListener('close', closed);
    document.addEventListener('close', closed, true);
    change(byId('fs'));
    expect(shown).toEqual(['a', 'b']);
    expect([a.element.parentElement, b.element.parentElement]).toEqual([document.body, document.body]);
    await flush();
    expect(closed).not.toHaveBeenCalled();
    // A real close afterwards reaches the page.
    (byId('b') as HTMLDialogElement).close();
    await flush();
    expect(closed).toHaveBeenCalledTimes(1);
    document.removeEventListener('close', closed, true);
  });

  it('shows only the dialogs above the one that holds the element', () => {
    mount('<button id="t">t</button>');
    open('a', byId('t'));
    open('b', byId('a1'));
    open('c', byId('b1'));
    change(byId('b1'));
    expect(shown).toEqual(['c']);
    change(null);
    expect(shown).toEqual([]);
    change(byId('c1'));
    expect(shown).toEqual([]);
  });

  it('finds the dialog that holds an element of a shadow tree', () => {
    mount('<button id="t">t</button><div id="wc"></div>');
    const { root, trigger } = shadowTrigger();
    root.innerHTML += '<dialog id="s"><button id="video">v</button></dialog>';
    showModalDialog(byId('s', root) as HTMLDialogElement);
    open('b', trigger);
    Object.defineProperty(root, 'fullscreenElement', { configurable: true, value: byId('video', root) });
    change(byId('wc'));
    expect(shown).toEqual(['b']);
  });

  it('does it once when the browser fires both events, and again for the next element', () => {
    mount('<button id="t">t</button><section id="fs"></section><section id="other"></section>');
    open('a', byId('t'));
    change(byId('fs'));
    expect(shown).toEqual(['a']);
    change(byId('fs'), 'webkitfullscreenchange');
    expect(shown).toEqual([]);
    change(byId('other'));
    expect(shown).toEqual(['a']);
  });

  it('shows the popovers that are open in the dialog again above it', () => {
    mount('<button id="t">t</button><section id="fs"></section>');
    open('a', byId('t'));
    byId('a').insertAdjacentHTML('beforeend', '<div id="p" popover data-shown></div><div id="q" popover></div>');
    const calls: string[] = [];
    HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
      calls.push(`hide ${this.id}`);
    };
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      calls.push(`show ${this.id}`);
    };
    setFullscreen(byId('p'));
    // The element is outside every dialog here, so the dialog is shown again.
    change(byId('fs'));
    expect(calls).toEqual(['hide p', 'show p']);
  });
});

describe('a host on a fullscreen change', () => {
  it('is not put into itself when its own content goes fullscreen', () => {
    mount('<button id="t">t</button>');
    const host = createPortalHost({ getTrigger: () => byId('t'), getDirection: () => 'ltr' });
    hosts.push(host);
    host.element.innerHTML = '<div id="in"></div>';
    setFullscreen(byId('in'));
    expect(() => document.dispatchEvent(new Event('fullscreenchange'))).not.toThrow();
    expect(host.element.parentElement).toBe(document.body);
  });

  it('moves for a dialog that is not modal', () => {
    mount('<button id="t">t</button><section id="fs"></section>');
    const host = open('a', byId('t'), 'non-modal');
    setFullscreen(byId('fs'));
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(host.element.parentElement).toBe(byId('fs'));
  });
});

describe('the modes of a dialog whose trigger left the document', () => {
  it('follow the trigger of the dialog that held it, step by step', async () => {
    mount('<div id="scope" data-mode="dark"><button id="t">t</button></div>');
    const a = open('a', byId('t'), 'modal', true);
    const b = open('b', byId('a1'), 'modal', true);
    const c = open('c', byId('b1'), 'modal', true);
    b.destroy();
    a.destroy();
    byId('scope').setAttribute('data-mode', 'light');
    await flush();
    expect(c.element.getAttribute('data-mode')).toBe('light');
    byId('scope').remove();
    document.documentElement.setAttribute('dir', 'rtl');
    await flush();
    document.documentElement.removeAttribute('dir');
    expect(c.element.getAttribute('data-mode')).toBe('light');
  });

  it('are there from the start when the first dialog is gone already, removed before its host', () => {
    mount('<div id="scope" data-mode="dark"><button id="t">t</button></div>');
    const a = open('a', byId('t'), 'modal', true);
    const trigger = byId('a1');
    byId('a').remove();
    a.destroy();
    expect(open('c', trigger, 'modal', true).element.getAttribute('data-mode')).toBe('dark');
  });

  it.each([
    ['a menu', null],
    ['a dialog that is not modal', 'non-modal' as const],
  ])('follow the trigger of the overlay that held it: %s', async (_name, kind) => {
    mount('<div id="scope" data-mode="dark"><button id="t">t</button></div>');
    const first = open('a', byId('t'), kind);
    const next = open('c', byId('a1'), 'modal', true);
    byId('a').remove();
    first.destroy();
    byId('scope').setAttribute('data-mode', 'light');
    await flush();
    expect(next.element.getAttribute('data-mode')).toBe('light');
  });

  it.each(['scope', 'page'])('follow the %s when only the trigger is gone', async (id) => {
    mount('<main id="page"><div id="scope"><button id="t">t</button></div></main>');
    byId(id).setAttribute('data-mode', 'dark');
    const host = open('a', byId('t'), 'modal', true);
    byId(id === 'page' ? 'scope' : 't').remove();
    byId(id).setAttribute('data-mode', 'light');
    await flush();
    expect(host.element.getAttribute('data-mode')).toBe('light');
  });

  it('follow the overlay that held it when its content was removed before the next host is made', async () => {
    mount('<div id="scope" data-mode="dark"><button id="t">t</button></div>');
    const menu = open('a', byId('t'), null);
    const trigger = byId('a1');
    trigger.focus = () => undefined;
    vi.spyOn(document, 'activeElement', 'get').mockReturnValue(trigger);
    captureFocusReturn({ getTrigger: () => null, restoreTo: 'opener', document }).destroy();
    byId('a').remove();
    menu.destroy();
    const next = open('c', trigger, 'modal', true);
    expect(next.element.getAttribute('data-mode')).toBe('dark');
    byId('scope').setAttribute('data-mode', 'light');
    await flush();
    expect(next.element.getAttribute('data-mode')).toBe('light');
  });

  it('still follow when the content leaves the host after the next host was made', async () => {
    mount('<div id="scope" data-mode="dark"><button id="t">t</button></div>');
    const first = open('a', byId('t'), 'non-modal');
    const trigger = byId('a1');
    first.destroy();
    const next = open('c', trigger, 'modal', true);
    first.element.replaceChildren();
    byId('scope').setAttribute('data-mode', 'light');
    await flush();
    expect(next.element.getAttribute('data-mode')).toBe('light');
  });
});
