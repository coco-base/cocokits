// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { showModalDialog } from '../index';
import { mount, must } from './helpers';

// jsdom has no top layer: `showModal()` marks the dialog, and `:modal` matches the mark. It has no inertness either,
// so these tests check which dialogs are refreshed and that nothing stays behind.
beforeEach(() => {
  const real = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return real.call(this, selector);
  });
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
  };
});

afterEach(() => {
  document.body.innerHTML = '';
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  vi.restoreAllMocks();
});

/** Calls `showModalDialog` and returns the ids of the elements whose `inert` changed, once per change. */
function refreshedBy(dialog: HTMLElement, root: Node = document): string[] {
  const observer = new MutationObserver(() => undefined);
  observer.observe(root, { attributes: true, attributeFilter: ['inert'], subtree: true });
  showModalDialog(dialog as HTMLDialogElement);
  const ids = observer.takeRecords().map((record) => (record.target as Element).id);
  observer.disconnect();
  return ids;
}

describe('showModalDialog', () => {
  it('opens the dialog as a modal and changes nothing else when it is the only one', () => {
    const { byId } = mount('<button id="page">page</button><dialog id="d"></dialog>');
    expect(refreshedBy(byId('d'))).toEqual([]);
    expect(byId('d').matches(':modal')).toBe(true);
  });

  it('refreshes the open modal dialog around it and leaves no attribute behind', () => {
    const { byId } = mount('<dialog id="outer" open data-modal><dialog id="inner"></dialog></dialog>');
    const before = byId('outer').getAttributeNames();
    expect(refreshedBy(byId('inner'))).toEqual(['outer', 'outer']);
    expect(byId('outer').getAttributeNames()).toEqual(before);
    expect(byId('inner').hasAttribute('inert')).toBe(false);
  });

  it('refreshes an open modal dialog next to it', () => {
    const { byId } = mount('<dialog id="outer" open data-modal></dialog><dialog id="inner"></dialog>');
    expect(refreshedBy(byId('inner'))).toEqual(['outer', 'outer']);
  });

  it('refreshes every open modal dialog below a third one', () => {
    const { byId } = mount(
      '<dialog id="a" open data-modal><dialog id="b" open data-modal><dialog id="c"></dialog></dialog></dialog>',
    );
    expect(refreshedBy(byId('c'))).toEqual(['a', 'a', 'b', 'b']);
  });

  it('leaves a closed dialog and one that is not modal alone', () => {
    const { byId } = mount('<dialog id="closed"></dialog><dialog id="plain" open></dialog><dialog id="d"></dialog>');
    expect(refreshedBy(byId('d'))).toEqual([]);
  });

  it('keeps the inert of the author on an outer dialog', () => {
    const { byId } = mount('<dialog id="outer" open data-modal inert="x"></dialog><dialog id="d"></dialog>');
    expect(refreshedBy(byId('d'))).toEqual([]);
    expect(byId('outer').getAttribute('inert')).toBe('x');
  });

  it('finds the outer dialogs in its shadow root and in the document', () => {
    const { byId } = mount('<dialog id="page" open data-modal><div id="host"></div></dialog>');
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = '<dialog id="outer" open data-modal><dialog id="inner"></dialog></dialog>';
    const inner = must(shadow.getElementById('inner'));
    expect(refreshedBy(inner, shadow)).toEqual(['outer', 'outer']);
    expect(refreshedBy(inner)).toEqual(['page', 'page']);
  });

  it('finds a dialog it opened in a shadow root next to the new one, and forgets it once it is gone', () => {
    const { byId } = mount('<div id="host"></div><dialog id="d"></dialog><dialog id="e"></dialog>');
    const shadow = byId('host').attachShadow({ mode: 'closed' });
    shadow.innerHTML = '<dialog id="outer"></dialog>';
    const outer = must(shadow.getElementById('outer'));
    showModalDialog(outer as HTMLDialogElement);
    expect(refreshedBy(byId('d'), shadow)).toEqual(['outer', 'outer']);
    outer.remove();
    expect(refreshedBy(byId('e'), outer)).toEqual([]);
  });

  describe('with keepOrder, after a refused close', () => {
    const dialogs = (): HTMLDialogElement[] => {
      const { byId } = mount(
        '<dialog id="a"><button id="a1">a</button></dialog><dialog id="b"><button id="b1">b</button><input id="b2" /></dialog><dialog id="c"></dialog>',
      );
      return ['a', 'b', 'c'].map((id) => byId(id) as HTMLDialogElement);
    };
    let shown: string[] = [];
    beforeEach(() => {
      shown = [];
      HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
        this.setAttribute('open', '');
        this.setAttribute('data-modal', '');
        shown.push(this.id);
        this.querySelector('button')?.focus();
      };
      HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
        this.removeAttribute('open');
        this.removeAttribute('data-modal');
      };
    });
    afterEach(() => {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    });

    it('puts the dialog below those that opened after it, also when they opened while it was closed', () => {
      const [a, b, c] = dialogs().map(must) as [HTMLDialogElement, HTMLDialogElement, HTMLDialogElement];
      showModalDialog(a);
      showModalDialog(b);
      a.close();
      showModalDialog(c);
      shown = [];
      showModalDialog(a, { keepOrder: true });
      expect(shown).toEqual(['a', 'b', 'c']);
      b.close();
      shown = [];
      showModalDialog(b, { keepOrder: true });
      expect(shown).toEqual(['b', 'c']);
    });

    it('keeps the focus in the newest dialog and lets the page see no focus event', () => {
      const [a, b] = dialogs().map(must) as [HTMLDialogElement, HTMLDialogElement];
      showModalDialog(a);
      showModalDialog(b);
      const input = must(b.querySelector('input'));
      input.focus();
      a.close();
      const seen = vi.fn();
      document.addEventListener('focusin', seen, true);
      showModalDialog(a, { keepOrder: true });
      expect(document.activeElement).toBe(input);
      expect(seen).not.toHaveBeenCalled();
      a.querySelector('button')?.focus();
      expect(seen).toHaveBeenCalledTimes(1);
      document.removeEventListener('focusin', seen, true);
    });

    it('just opens the dialog when none opened after it', () => {
      const [a, b] = dialogs().map(must) as [HTMLDialogElement, HTMLDialogElement];
      showModalDialog(a);
      showModalDialog(b);
      b.close();
      shown = [];
      showModalDialog(b, { keepOrder: true });
      expect(shown).toEqual(['b']);
      expect(document.activeElement).toBe(b.querySelector('button'));
    });
  });
});
