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
});
