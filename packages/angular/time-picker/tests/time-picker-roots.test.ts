import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACES, containerIn, findIn, type Place } from '../../tests/root-places';
import { CckTimePickerImports } from '../index';
import { stubOverlay } from './fixtures';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
  for (const place of document.querySelectorAll('[data-place]')) place.remove();
});

describe.each(PLACES)('a time picker that becomes read-only with the focus on its trigger, in $modes', ({ modes }) => {
  it.each(['closed', 'open'])('list %s: the focus goes to the first segment', async (list) => {
    const readonly = signal(false);
    const { fixture } = await render(`<cck-time-picker aria-label="Start" locale="en-US" [readonly]="readonly()" />`, {
      imports: [...CckTimePickerImports],
      componentProperties: { readonly },
    });
    const container = containerIn(modes);
    const place = container.getRootNode() as Place;
    container.append(fixture.nativeElement as HTMLElement);
    const trigger = findIn(place, '.cck-time-picker__trigger');
    trigger.focus();
    if (list === 'open') trigger.click();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe(String(list === 'open'));
    expect(place.activeElement).toBe(trigger);
    readonly.set(true);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(place.activeElement).toBe(findIn(place, '[data-type="hour"]'));
  });
});
