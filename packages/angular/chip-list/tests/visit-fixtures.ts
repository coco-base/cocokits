import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { expect, vi } from 'vitest';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckChipListImports, type ChipListItem } from '../index';
import { must } from './fixtures';

/** Who draws the chips, and what the browser sends when it removes the element that has the focus. */
export const cases = [
  { name: 'written chips, no event on a removal (Firefox, WebKit)', written: true, sends: false },
  { name: 'written chips, blur on a removal (Chromium)', written: true, sends: true },
  { name: 'drawn chips, no event on a removal (Firefox, WebKit)', written: false, sends: false },
  { name: 'drawn chips, blur on a removal (Chromium)', written: false, sends: true },
];
export type VisitCase = (typeof cases)[number];

@Component({
  imports: [...CckChipListImports, ...CckChipImports, ...CckFormFieldImports],
  template: `
    <cck-form-field>
      <cck-chip-list
        aria-label="Dishes"
        [(value)]="dishes"
        [disabled]="disabled()"
        [readonly]="readOnly()"
        (touch)="log.push('touch')"
      >
        @if (written()) {
          @for (entry of dishes(); track entry.value) {
            <cck-chip [removable]="true" [selected]="entry.selected" [disabled]="entry.disabled === true">{{
              entry.value
            }}</cck-chip>
          }
        }
      </cck-chip-list>
    </cck-form-field>
  `,
})
class Host {
  readonly dishes = signal<readonly ChipListItem[]>([]);
  readonly written = signal(true);
  readonly disabled = signal(false);
  readonly readOnly = signal(false);
  readonly log: string[] = [];
}

export const textbox = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox');
export const removeOf = (text: string): HTMLElement => screen.getByRole('button', { name: `Remove ${text}` });
export const list = (): HTMLElement => must(document.querySelector<HTMLElement>('cck-chip-list'));
/** The classes of the elements that show the focus. */
export const marks = (): (string | undefined)[] =>
  [...document.querySelectorAll('[data-focused]')].map((element) => element.classList[0]);

/** Sends `blur` and `focusout` when the element with the focus is removed. jsdom sends nothing. */
function sendBlurOnRemoval(): void {
  const remove = Reflect.get(Element.prototype, 'remove');
  vi.spyOn(Element.prototype, 'remove').mockImplementation(function (this: Element) {
    const active = document.activeElement;
    // Chromium sends the events while the element is still in the document.
    if (active instanceof HTMLElement && this.contains(active)) active.blur();
    remove.call(this);
  });
}

/** Renders a list of the entries in a Form field and puts the focus on a button of it. */
export async function visitList({ written, sends }: VisitCase, entries: readonly ChipListItem[], button: string) {
  const { fixture } = await render(Host);
  const host = fixture.componentInstance;
  host.written.set(written);
  host.dishes.set(entries);
  await fixture.whenStable();
  const target = screen.getByRole('button', { name: button });
  target.focus();
  await fixture.whenStable();
  expect(marks()).toEqual(['cck-form-field', 'cck-chip-list']);
  if (sends) sendBlurOnRemoval();
  /** A lost focus is told after a frame. */
  const settle = async (): Promise<void> => {
    await fixture.whenStable();
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 20);
      });
    });
    await fixture.whenStable();
  };
  /** The visit goes on with the focus on an element of the list, and ends with one report when the user leaves. */
  const expectVisit = async (focused: HTMLElement): Promise<void> => {
    await settle();
    expect(document.activeElement).toBe(focused);
    expect(host.log).toEqual([]);
    expect(list().hasAttribute('data-touched')).toBe(false);
    expect(marks()).toEqual(['cck-form-field', 'cck-chip-list']);
    focused.blur();
    await settle();
    expectLeft();
  };
  /** The focus left the list, and one report told it. */
  const expectLeft = (): void => {
    expect(document.activeElement).toBe(document.body);
    expect(host.log).toEqual(['touch']);
    expect(list().hasAttribute('data-touched')).toBe(true);
    expect(marks()).toEqual([]);
  };
  return { fixture, host, target, settle, expectVisit, expectLeft };
}
