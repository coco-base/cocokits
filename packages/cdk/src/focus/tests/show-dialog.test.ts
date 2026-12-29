// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { showDialog } from '../show-dialog';

/** A dialog whose native open calls note which children are `inert` while they run. */
function setup(fail = false): { dialog: HTMLDialogElement; inert: () => boolean[]; calls: [string, boolean[]][] } {
  const dialog = document.createElement('dialog');
  dialog.innerHTML = '<input /><p inert>Off</p><button>Save</button>';
  document.body.append(dialog);
  const inert = (): boolean[] => [...dialog.children].map((child) => child.hasAttribute('inert'));
  const calls: [string, boolean[]][] = [];
  const open = (name: string) => (): void => {
    if (fail) throw new Error('not connected');
    calls.push([name, inert()]);
  };
  dialog.show = open('show');
  dialog.showModal = open('showModal');
  return { dialog, inert, calls };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('showDialog', () => {
  it.each([false, 'dialog', 'first-heading', '#save'])('keeps the focus off the content for %s', (autoFocus) => {
    const { dialog, inert, calls } = setup();
    showDialog(dialog, { modal: true, autoFocus });
    showDialog(dialog, { modal: false, autoFocus });
    expect(calls).toEqual([
      ['showModal', [true, true, true]],
      ['show', [true, true, true]],
    ]);
    expect(inert()).toEqual([false, true, false]);
  });

  it.each([undefined, true, 'first-tabbable'])('leaves the content alone for %s', (autoFocus) => {
    const { dialog, calls } = setup();
    showDialog(dialog, { modal: true, autoFocus });
    expect(calls).toEqual([['showModal', [false, true, false]]]);
  });

  it('gives the content back when the dialog does not open', () => {
    const { dialog, inert } = setup(true);
    expect(() => {
      showDialog(dialog, { modal: true, autoFocus: 'dialog' });
    }).toThrow('not connected');
    expect(inert()).toEqual([false, true, false]);
  });
});
