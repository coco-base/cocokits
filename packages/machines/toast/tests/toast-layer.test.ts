// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { need } from './fixtures';
import { createToastAnnouncer, createToastLayer, createToastStore, type ToastLayer } from '../index';

const calls: string[] = [];
let layers: ToastLayer[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  calls.length = 0;
  // jsdom has no top layer: emulate `:modal` (a dialog marked with `data-modal`) and the popover methods.
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    return selector === ':modal' && this.localName === 'dialog' && this.hasAttribute('data-modal');
  });
  HTMLElement.prototype.showPopover = vi.fn(function (this: HTMLElement) {
    calls.push('show');
  });
  HTMLElement.prototype.hidePopover = vi.fn(function (this: HTMLElement) {
    calls.push('hide');
  });
});

afterEach(() => {
  for (const layer of layers) layer.destroy();
  layers = [];
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, 'fullscreenElement');
  Reflect.deleteProperty(Element.prototype, 'moveBefore');
  document.body.innerHTML = '';
});

function makeLayer(): ToastLayer {
  const layer = createToastLayer({ requestFrame: (callback) => void setTimeout(callback, 16) });
  layers.push(layer);
  return layer;
}

function mount(markup: string): void {
  document.body.insertAdjacentHTML('beforeend', markup);
}
const byId = (id: string): HTMLElement => need(document.getElementById(id));
/** The parent element of the layer element, where its host sits. */
const containerOf = (layer: ToastLayer): Element => need(need(layer.element.parentElement).parentElement);

describe('the layer element', () => {
  it('holds the two live regions before any toast and starts in the body', () => {
    const layer = makeLayer();
    expect(containerOf(layer)).toBe(document.body);
    expect(layer.element.getAttribute('class')).toBeNull();
    const regions = [...layer.element.children].map((region) => [
      region.getAttribute('role'),
      region.getAttribute('aria-live'),
      region.getAttribute('aria-atomic'),
    ]);
    expect(regions).toEqual([
      ['status', 'polite', 'true'],
      ['status', 'assertive', 'true'],
    ]);
  });

  it('is in a popover host that the layer shows again on raise, hide first', () => {
    const layer = makeLayer();
    expect(layer.element.parentElement?.getAttribute('popover')).toBe('manual');
    calls.length = 0;
    layer.raise();
    expect(calls).toEqual(['hide', 'show']);
  });

  it('removes the layer and the host on destroy, once', () => {
    const layer = makeLayer();
    layer.destroy();
    layer.destroy();
    expect(layer.element.isConnected).toBe(false);
    expect(document.body.querySelector('[popover]')).toBeNull();
  });
});

describe('the place follows the rule', () => {
  const dialog = (id: string, inner = ''): string =>
    `<dialog data-modal open id="${id}"><button id="${id}-btn">b</button>${inner}</dialog>`;

  it.each([
    ['no modal dialog, no fullscreen element', () => undefined, () => document.body],
    [
      'a modal dialog opens and takes focus',
      () => {
        mount(dialog('d'));
        byId('d-btn').focus();
      },
      () => byId('d'),
    ],
    [
      'a second modal dialog opens inside it and takes focus',
      () => {
        mount(dialog('outer', dialog('inner')));
        byId('inner-btn').focus();
      },
      () => byId('inner'),
    ],
    [
      'an element is fullscreen',
      () => {
        mount('<section id="fs"></section>');
        Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: byId('fs') });
        document.body.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      },
      () => byId('fs'),
    ],
  ])('start state: %s', (_row, arrange, expected) => {
    const layer = makeLayer();
    const element = layer.element;
    arrange();
    layer.check();
    expect(containerOf(layer)).toBe(expected());
    expect(layer.element).toBe(element);
  });

  it('moves on focusin, keeps the same nodes and moves back when the dialog closes', () => {
    const layer = makeLayer();
    const toast = document.createElement('div');
    const button = document.createElement('button');
    toast.append(button);
    layer.element.append(toast);
    mount(dialog('d'));
    byId('d-btn').focus();
    expect(containerOf(layer)).toBe(byId('d'));
    expect(layer.element.firstElementChild).not.toBeNull();
    expect(toast.parentElement).toBe(layer.element);
    expect(document.body.querySelectorAll(':scope > [popover]')).toHaveLength(0);

    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    byId('d').removeAttribute('data-modal');
    byId('d').dispatchEvent(new Event('close'));
    expect(containerOf(layer)).toBe(document.body);
    expect(toast.parentElement).toBe(layer.element);
  });

  it('keeps its place while focus moves into a toast of the layer', () => {
    const layer = makeLayer();
    const button = document.createElement('button');
    layer.element.append(button);
    mount(dialog('d'));
    byId('d-btn').focus();
    button.focus();
    layer.check();
    expect(containerOf(layer)).toBe(byId('d'));
  });

  it('keeps its place while focus is in the outer dialog after the inner one closed', () => {
    const layer = makeLayer();
    mount(dialog('outer', dialog('inner')));
    byId('inner-btn').focus();
    expect(containerOf(layer)).toBe(byId('inner'));
    byId('inner').removeAttribute('data-modal');
    byId('outer-btn').focus();
    expect(containerOf(layer)).toBe(byId('outer'));
  });

  it('stays until the next focusin when the dialog is removed without close()', () => {
    const layer = makeLayer();
    mount(dialog('d'));
    byId('d-btn').focus();
    byId('d').remove();
    expect(layer.element.isConnected).toBe(false);
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    expect(containerOf(layer)).toBe(document.body);
  });

  it.each([
    ['with moveBefore', true],
    ['without moveBefore', false],
  ])('moves the layer element %s', (_row, has) => {
    const moveBefore = vi.fn(function (this: Element, node: Node, child: Node | null) {
      this.insertBefore(node, child);
    });
    if (has) Object.defineProperty(Element.prototype, 'moveBefore', { configurable: true, value: moveBefore });
    const layer = makeLayer();
    mount(dialog('d'));
    byId('d-btn').focus();
    expect(moveBefore).toHaveBeenCalledTimes(has ? 1 : 0);
    expect(containerOf(layer)).toBe(byId('d'));
  });

  it('moves the layer element to the body when the dialog was removed before it closed, also with moveBefore', () => {
    // The platform throws when a node moves from a tree that left the document into the document.
    const moveBefore = vi.fn(function (this: Element, node: Node, child: Node | null) {
      if (!node.isConnected) throw new DOMException('Not connected', 'HierarchyRequestError');
      this.insertBefore(node, child);
    });
    Object.defineProperty(Element.prototype, 'moveBefore', { configurable: true, value: moveBefore });
    const layer = makeLayer();
    mount(dialog('d'));
    byId('d-btn').focus();
    expect(containerOf(layer)).toBe(byId('d'));
    byId('d').remove();
    document.body.focus();
    document.dispatchEvent(new FocusEvent('focusin'));
    expect(containerOf(layer)).toBe(document.body);
    expect(layer.element.isConnected).toBe(true);
  });
});

describe('announcer', () => {
  it('adds a text one frame later and removes it 1000 ms after that, in the region of the priority', () => {
    const layer = makeLayer();
    const [polite, assertive] = [...layer.element.children] as HTMLElement[];
    layer.announcer.announce('Saved', 'low');
    layer.announcer.announce('Failed', 'high');
    expect([polite?.textContent, assertive?.textContent]).toEqual(['', '']);
    vi.advanceTimersByTime(16);
    expect([polite?.textContent, assertive?.textContent]).toEqual(['Saved', 'Failed']);
    vi.advanceTimersByTime(999);
    expect(polite?.textContent).toBe('Saved');
    vi.advanceTimersByTime(1);
    expect([polite?.textContent, assertive?.textContent]).toEqual(['', '']);
  });

  it('hides the regions visually and exposes them as the announcer regions', () => {
    const parent = document.createElement('div');
    const announcer = createToastAnnouncer({ parent });
    expect(announcer.regions.low.style.clipPath).toBe('inset(50%)');
    expect(announcer.regions.high.getAttribute('aria-live')).toBe('assertive');
    announcer.destroy();
    expect(parent.children).toHaveLength(0);
  });

  it('speaks nothing after destroy', () => {
    const parent = document.createElement('div');
    const announcer = createToastAnnouncer({ parent, requestFrame: (callback) => void setTimeout(callback, 16) });
    announcer.announce('Late', 'low');
    announcer.destroy();
    vi.advanceTimersByTime(2000);
    expect(announcer.regions.low.textContent).toBe('');
  });
});

describe('with a store', () => {
  it('adds the text of a toast added while the anchor changed after the layer moved', () => {
    const layer = makeLayer();
    const roots = new Map<string, HTMLElement>();
    const store = createToastStore({
      duration: 0,
      getLayer: () => layer,
      getElement: (id) => roots.get(id) ?? null,
      afterRender: (run) => {
        for (const toast of store.list()) {
          if (roots.has(toast.id)) continue;
          const root = document.createElement('div');
          root.textContent = toast.description ?? '';
          roots.set(toast.id, root);
          layer.element.append(root);
        }
        run();
      },
    });
    mount('<dialog data-modal open id="d"><button id="d-btn">b</button></dialog>');
    const check = vi.spyOn(layer, 'check');
    byId('d-btn').focus();
    check.mockClear();
    store.add({ id: 'a', description: 'Hello' });
    expect(check).toHaveBeenCalledTimes(1);
    expect(containerOf(layer)).toBe(byId('d'));
    vi.advanceTimersByTime(16);
    expect(layer.element.children[0]?.textContent).toBe('Hello');
    expect(roots.get('a')?.parentElement).toBe(layer.element);
    store.destroy();
  });
});
