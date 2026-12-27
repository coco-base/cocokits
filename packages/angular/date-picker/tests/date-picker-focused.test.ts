import { Renderer2, computed, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { provideCckConfig } from '@cocokits/angular-core';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckDatePickerImports } from '../index';
import { pickerCases, root, segment, spinbuttons, stubOverlayApis } from './fixtures';

const imports = [...CckDatePickerImports, ...CckFormFieldImports];

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Stops each `focusout` before the page hears it: Firefox and WebKit send none for a removed element. */
function stopFocusOut(fixture: ComponentFixture<unknown>): void {
  const renderer = fixture.debugElement.injector.get(Renderer2);
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  onTestFinished(renderer.listen('window', 'focusout', stop, { capture: true }));
}

describe('DatePicker data-focused when minView removes a segment', () => {
  it.each([
    { name: 'goes with the removed segment', focused: 'day', after: false },
    { name: 'stays when another segment has the focus', focused: 'month', after: true },
  ])('$name', async ({ focused, after }) => {
    const picker = `<cck-date-picker aria-label="Visit" locale="en-US" [minView]="minView" (touch)="touch()" />`;
    const touch = vi.fn();
    const { rerender, fixture } = await render(picker, { imports, componentProperties: { minView: 'day', touch } });
    segment(focused).focus();
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(true);
    stopFocusOut(fixture);
    await rerender({ componentProperties: { minView: 'month', touch } });
    await fixture.whenStable();
    expect(spinbuttons()).toHaveLength(2);
    expect(document.activeElement).toBe(after ? segment(focused) : document.body);
    expect(root().hasAttribute('data-focused')).toBe(after);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });
});

describe('DatePicker data-focused when a new locale moves the focused segment', () => {
  it.each(
    pickerCases.flatMap((picker) =>
      ['its own locale', 'the locale of the app'].map((source) => ({ ...picker, source })),
    ),
  )('$name: goes with $source', async ({ tag, value: v, side, wrap, source }) => {
    const own = source === 'its own locale';
    const locale = signal('en-US');
    const touch = vi.fn();
    const { fixture } = await render(
      wrap(`<${tag} aria-label="Visit" [value]="v" ${own ? '[locale]="locale()"' : ''} (touch)="touch()" />`),
      {
        imports,
        providers: own ? [] : [provideCckConfig(computed(() => ({ locale: locale() })))],
        componentProperties: { v, locale, touch },
      },
    );
    const units = (): (string | undefined)[] => spinbuttons().map((element) => element.dataset.type);
    expect(units().slice(0, 2)).toEqual(['month', 'day']);
    segment('month', side).focus();
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(true);
    stopFocusOut(fixture);
    locale.set('de-DE');
    await fixture.whenStable();
    expect(units().slice(0, 2)).toEqual(['day', 'month']);
    expect(document.activeElement).toBe(document.body);
    expect(root().hasAttribute('data-focused')).toBe(false);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });
});
