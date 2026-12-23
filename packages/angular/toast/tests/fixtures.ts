import { ApplicationRef, Component, TemplateRef, inject, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import { vi } from 'vitest';
import { CCK_TOAST_DATA, CckToast, CckToastImports, CckToastRef } from '../index';

/** jsdom has no Popover API: the portal host and the layer call these. */
export function stubPopover(): void {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = vi.fn();
}

/** The app of the tests: an opener button, own content and a template. */
@Component({
  selector: 'toast-host',
  imports: [CckToastImports],
  template: `
    <button id="opener">Open</button>
    <ng-template #tpl let-data let-toastRef="toastRef">
      <cck-toast-title>{{ data }}</cck-toast-title>
      <cck-toast-description id="tpl-text">From a template</cck-toast-description>
      <button cckToastClose aria-label="Dismiss it" id="tpl-close">x</button>
    </ng-template>
  `,
})
export class ToastHost {
  readonly service = inject(CckToast);
  readonly template = viewChild.required<TemplateRef<unknown>>('tpl');
}

/** Own content: all four parts. */
@Component({
  selector: 'toast-body',
  imports: [CckToastImports],
  template: `
    <cck-toast-title>{{ data }}</cck-toast-title>
    <cck-toast-description>Own description</cck-toast-description>
    <button cckToastAction>Act</button>
    <button cckToastClose></button>
  `,
})
export class ToastBody {
  readonly data = inject(CCK_TOAST_DATA);
  readonly ref = inject(CckToastRef);
}

/** The timers of a Toast test are fake: the announcer also waits for an animation frame. */
export function useFakeClock(): void {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'Date', 'requestAnimationFrame', 'cancelAnimationFrame'],
  });
}

/** Renders the host; the first toast needs the service, so it is created here. */
export async function setup(): Promise<{ host: ToastHost; service: CckToast }> {
  const { fixture } = await render(ToastHost);
  return { host: fixture.componentInstance, service: fixture.componentInstance.service };
}

/** Lets change detection and the hooks after render run. */
export async function settle(): Promise<void> {
  TestBed.inject(ApplicationRef).tick();
  await TestBed.inject(ApplicationRef).whenStable();
}

/** Renders, then runs the timers that are due now and renders what they changed, such as a removed toast. */
export async function flush(): Promise<void> {
  await settle();
  await vi.advanceTimersByTimeAsync(0);
  await settle();
}

export const toasts = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('.cck-toast'));
export const viewport = (): HTMLElement | null => document.querySelector<HTMLElement>('.cck-toast__viewport');

/** The element, or a failed test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('expected a value');
  return value;
}

/** The root of the toast with this id. */
export const toastById = (id: string): HTMLElement =>
  must(document.querySelector(`[id="${id}-description"]`)?.closest<HTMLElement>('.cck-toast'));
