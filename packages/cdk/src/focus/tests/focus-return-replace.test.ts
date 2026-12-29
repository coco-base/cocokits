// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { captureFocusReturn, type FocusReturn } from '../index';

afterEach(() => {
  document.body.innerHTML = '';
});

const find = (id: string): HTMLElement | null => document.getElementById(id);

/** Opens an overlay with one control from code. It has a trigger that nobody pressed. */
function open(id: string): FocusReturn {
  const back = captureFocusReturn({
    getTrigger: () => find(`${id}-trigger`),
    getContent: () => find(id),
    restoreTo: 'opener',
    document,
  });
  document.body.insertAdjacentHTML('beforeend', `<div id="${id}"><button id="${id}-in">x</button></div>`);
  find(`${id}-in`)?.focus();
  return back;
}

function mountPage(): void {
  document.body.innerHTML =
    '<button id="page">p</button><button id="b-trigger">b</button><button id="c-trigger">c</button>';
  find('page')?.focus();
}

describe('captureFocusReturn of an overlay that replaced another one', () => {
  it('returns to the first opener when each overlay closed before the next but one opened', () => {
    mountPage();
    const first = open('a');
    const second = open('b');
    find('a')?.remove();
    first.restore();
    const third = open('c');
    find('b')?.remove();
    second.restore();
    find('c')?.remove();
    third.restore();
    expect(document.activeElement?.id).toBe('page');
  });

  it('prefers the first opener to its own trigger when nothing had the focus as it opened', () => {
    mountPage();
    const first = open('a');
    // The framework takes the first one out before the next one opens, so the focus is on the body.
    find('a')?.remove();
    const second = open('b');
    first.restore();
    find('b')?.remove();
    const third = open('c');
    second.restore();
    expect(document.activeElement?.id).toBe('c-in');
    find('c')?.remove();
    third.restore();
    expect(document.activeElement?.id).toBe('page');
  });
});
