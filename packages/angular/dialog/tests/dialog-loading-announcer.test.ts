import { Component, ElementRef, inject, viewChild, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectLoadingAnnouncer } from '@cocokits/angular-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialog, CckDialogImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';
import { must } from './service-fixtures';

/** A labelled input that loads from the start. */
@Component({
  selector: 'loading-field',
  template: `
    <label for="city">City</label>
    <input #city id="city" aria-busy="true" [attr.aria-describedby]="described() ? 'city-loading' : null" />
  `,
})
class LoadingField {
  private readonly city = viewChild.required<ElementRef<HTMLElement>>('city');
  protected readonly described = injectLoadingAnnouncer({
    getElement: () => this.city().nativeElement,
    getLoading: () => true,
    descriptionId: 'city-loading',
    getDescription: () => 'Loading…',
    getAnnouncement: (name) => `${name}: loading`,
  });
}

@Component({
  imports: [CckDialogImports, LoadingField],
  template: `
    <ng-template cckDialog [open]="open">
      <dialog cckDialogContent aria-label="Address"><loading-field /></dialog>
    </ng-template>
  `,
})
class DeclarativePage {
  protected readonly open = true;
}

@Component({ template: '' })
class ServicePage {
  readonly ref = inject(CckDialog).open(LoadingField, { ariaLabel: 'Address' });
}

const regions = (): Element[] => Array.from(document.querySelectorAll('[aria-live]'));

describe('the loading speech in a Dialog', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubOverlayApis();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each<{ title: string; page: Type<unknown> }>([
    { title: 'a declarative Dialog', page: DeclarativePage },
    { title: 'a Dialog of the service', page: ServicePage },
  ])('describes and announces inside $title', ({ page }) => {
    TestBed.createComponent(page);
    TestBed.tick();
    const dialog = must(document.querySelector('dialog'));
    expect(dialog.hasAttribute('data-modal')).toBe(true);
    vi.advanceTimersByTime(16);

    const description = must(document.getElementById('city-loading'));
    expect(dialog.contains(description)).toBe(true);
    expect(description.textContent).toBe('Loading…');
    expect(document.getElementById('city')?.getAttribute('aria-describedby')).toBe('city-loading');
    expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
    expect(regions()).toHaveLength(1);
    const region = must(regions()[0]);
    expect(dialog.contains(region)).toBe(true);
    expect(region.textContent).toBe('');

    document.getElementById('city')?.focus();
    vi.advanceTimersByTime(900);
    expect(region.textContent).toBe('');
    vi.advanceTimersByTime(116);
    expect(regions()).toEqual([region]);
    expect(region.textContent).toBe('City: loading');
  });
});
