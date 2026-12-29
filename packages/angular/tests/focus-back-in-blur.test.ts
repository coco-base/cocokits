import { ApplicationRef, Renderer2 } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { controls, visit } from './disabled-while-focused';
import type { Row } from './disabled-while-focused';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Disables the control, and an app that enables it and focuses it again as soon as it hears the `blur`. */
async function visitAndLose(row: Row) {
  const view = await visit(row);
  const { fixture, locks, target, drop } = view;
  const lost = target();
  const stop = fixture.debugElement.injector.get(Renderer2).listen(lost, 'blur', () => {
    stop();
    locks.own.set(false);
    TestBed.inject(ApplicationRef).tick();
    lost.focus();
  });
  locks.own.set(true);
  fixture.detectChanges();
  drop();
  return { ...view, lost };
}

describe.each(controls)('$name, focused again by the blur handler of the app', (row) => {
  it.each([
    ['the browser tells the loss', true],
    ['no event tells the loss', false],
  ])('shows the focus and starts a visit that ends once: %s', async (_name, isTold) => {
    const { log, lost, settle, tell, marks, leave } = await visitAndLose(row);
    // The focus is back between the `blur` and the `focusout` of the browser.
    if (isTold) tell(lost);
    await settle();
    expect(document.activeElement).toBe(lost);
    expect(marks()).toEqual(row.shows);
    expect(log).toEqual(['touch']);
    await leave();
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch', 'touch']);
  });
});

const wholeControls = ['Slider', 'File upload', 'Chip list'];
describe.each(controls.filter(({ name }) => wholeControls.includes(name)))('$name, left with its window', (row) => {
  it('shows no focus when the window loses the focus, and the element stays the active one', async () => {
    const { log, target, settle, tell, marks } = await visit(row);
    const element = target();
    // Such an element matches no focus selector.
    const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      return selector.includes(':focus') ? false : matches.call(this, selector);
    });
    tell(element);
    await settle();
    expect(document.activeElement).toBe(element);
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch']);
  });
});
