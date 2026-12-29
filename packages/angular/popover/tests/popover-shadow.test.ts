import { Component, input } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CckPopoverImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

@Component({
  imports: [...CckPopoverImports],
  template: `
    <button [cckPopoverTriggerFor]="popover" [modal]="modal()">Share</button>
    <ng-template #popover>
      <cck-popover-content aria-label="Share link"><button>first</button><button>last</button></cck-popover-content>
    </ng-template>
    <button>after</button>
  `,
})
class Page {
  readonly modal = input(false);
}

const frame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });

it.each([
  { mode: 'open', modal: true, end: 'first', start: 'last' },
  { mode: 'open', modal: false, end: 'after', start: 'Share' },
  { mode: 'closed', modal: true, end: 'first', start: 'last' },
  { mode: 'closed', modal: false, end: 'after', start: 'Share' },
] as const)('Tab leaves the guards in the shadow root: $mode, modal $modal', async ({ mode, modal, end, start }) => {
  const { fixture } = await render(Page, { inputs: { modal } });
  const box = document.body.appendChild(document.createElement('div'));
  const root = box.attachShadow({ mode });
  root.append(fixture.nativeElement as HTMLElement);
  const button = (name: string): HTMLElement | undefined =>
    [...root.querySelectorAll('button')].find((element) => element.textContent.trim() === name);
  for (const [from, side, to] of [
    ['last', 'nextElementSibling', end],
    ['first', 'previousElementSibling', start],
  ] as const) {
    if (!root.querySelector('[role=dialog]')) button('Share')?.click();
    await fixture.whenStable();
    await frame();
    await frame();
    button(from)?.focus();
    const guard = root.querySelector('[role=dialog]')?.[side] as HTMLElement;
    expect(guard.tabIndex).toBe(0);
    guard.focus();
    expect(root.activeElement?.textContent).toBe(to);
    await fixture.whenStable();
    await frame();
    await frame();
    // The focus left the popover inside the shadow root, so it closes as in the page.
    if (to === 'after') expect(root.querySelector('[role=dialog]')).toBeNull();
  }
  box.remove();
});
