import { Component, signal, viewChild } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckSelect, CckSelectImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckSelectImports],
  template: `
    <cck-select aria-label="Month" [(value)]="value" [filter]="filter()">
      @for (month of ['Jan', 'Feb', 'Dec']; track month) {
        <cck-select-option [value]="month">{{ month }}</cck-select-option>
      }
    </cck-select>
  `,
})
class Host {
  readonly value = signal<string | null>('Dec');
  readonly filter = signal(false);
  readonly select = viewChild.required<CckSelect>(CckSelect);
}

describe('Select, the chosen option when the list opens', () => {
  /** The option that scrolls, with the place of the list at that moment: a list with no place has no scroll box. */
  const scrolled: string[] = [];
  beforeEach(() => {
    scrolled.length = 0;
    stubOverlayApis().mockImplementation(function (this: Element) {
      const side = this.closest('[data-side]')?.getAttribute('data-side') ?? 'no place';
      scrolled.push(`${this.textContent.trim()} ${side}`);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['a press', false],
    ['a press, with the filter', true],
    ['code', false],
  ])('scrolls into view once the list is placed, opened by %s', async (how, filter) => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.filter.set(filter);
    host.value.set('Feb');
    await fixture.whenStable();
    if (how === 'code') host.select().open();
    else screen.getByRole('combobox').click();
    await waitFor(() => {
      expect(scrolled).toEqual(['Feb bottom']);
    });
  });
});
