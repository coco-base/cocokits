import { Renderer2 } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { CckTimeFieldImports } from '../index';
import { segment } from './fixtures';

const imports = [...CckTimeFieldImports];
const root = (): HTMLElement => screen.getByRole('group', { name: 'At' });
const field = `<cck-time-field
  aria-label="At" locale="en-US" [granularity]="granularity" [disabled]="disabled" (touch)="touch()"
/>`;

/** Stops each `focusout` before the page hears it: Firefox and WebKit send none for a removed element. */
function stopFocusOut(fixture: ComponentFixture<unknown>): void {
  const renderer = fixture.debugElement.injector.get(Renderer2);
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  onTestFinished(renderer.listen('window', 'focusout', stop, { capture: true }));
}

describe('Time field data-focused when the layout changes', () => {
  it.each([
    { name: 'goes with the removed segment', focused: 'second', after: false },
    { name: 'stays when another segment has the focus', focused: 'hour', after: true },
  ])('$name', async ({ focused, after }) => {
    const touch = vi.fn();
    const properties = { granularity: 'second', disabled: false, touch };
    const { rerender, fixture } = await render(field, { imports, componentProperties: properties });
    segment(focused).focus();
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(true);
    stopFocusOut(fixture);
    await rerender({ componentProperties: { ...properties, granularity: 'minute' } });
    await fixture.whenStable();
    expect(document.querySelector('[data-type="second"]')).toBeNull();
    expect(document.activeElement).toBe(after ? segment(focused) : document.body);
    expect(root().hasAttribute('data-focused')).toBe(after);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });
});

describe('Time field data-focused when the field is disabled', () => {
  it('goes with the blur that the browser sends, and does not come back when the field is enabled again', async () => {
    const properties = { granularity: 'minute', disabled: false, touch: vi.fn() };
    const { rerender, fixture } = await render(field, { imports, componentProperties: properties });
    segment('hour').focus();
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(true);
    await rerender({ componentProperties: { ...properties, disabled: true } });
    // The browser takes the focus off a disabled segment by itself. jsdom does not, so another element takes it.
    const other = document.body.appendChild(document.createElement('button'));
    other.focus();
    other.remove();
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(false);
    await rerender({ componentProperties: properties });
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});
