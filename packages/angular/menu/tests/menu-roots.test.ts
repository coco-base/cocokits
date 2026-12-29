import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACES, containerIn, findIn, type Place } from '../../tests/root-places';
import { CckMenuImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  for (const place of document.querySelectorAll('[data-place]')) place.remove();
});

@Component({
  imports: [CckMenuImports],
  template: `
    <button [cckMenuTriggerFor]="menu">Open</button>
    <ng-template #menu>
      <cck-menu-content>
        @if (shown() === 'item') {
          <cck-menu-item>Edit</cck-menu-item>
        }
        @if (shown() === 'sub-trigger') {
          <cck-menu-sub-trigger [cckMenuTriggerFor]="sub">Edit</cck-menu-sub-trigger>
        }
        <cck-menu-item>Other</cck-menu-item>
        <cck-menu-item>Last</cck-menu-item>
      </cck-menu-content>
    </ng-template>
    <ng-template #sub>
      <cck-menu-sub-content><cck-menu-item>Email</cck-menu-item></cck-menu-sub-content>
    </ng-template>
  `,
})
class Host {
  readonly shown = signal('');
}

const LEAVE = 80;

/** Angular destroys an item with `animate.leave` at once and removes its element after the animation. jsdom plays none. */
function leaveLater(element: HTMLElement): void {
  element.remove = () => {
    setTimeout(() => {
      Element.prototype.remove.call(element);
    }, LEAVE);
  };
}

describe.each(PLACES)('a focused part removed from an open menu, in $modes', ({ modes }) => {
  it.each([
    { part: 'item', leaves: 'at once' },
    { part: 'sub-trigger', leaves: 'at once' },
    { part: 'item', leaves: 'after an animation' },
    { part: 'sub-trigger', leaves: 'after an animation' },
  ])('$part, $leaves: the focus goes to the menu, and its keys work', async ({ part, leaves }) => {
    const { fixture } = await render(Host);
    const container = containerIn(modes);
    const place = container.getRootNode() as Place;
    container.append(fixture.nativeElement as HTMLElement);
    fixture.componentInstance.shown.set(part);
    findIn(place, 'button', 'Open').click();
    await vi.waitFor(() => {
      expect(place.activeElement).toBe(findIn(place, '[role=menuitem]', 'Edit'));
    });
    const item = findIn(place, '[role=menuitem]', 'Edit');
    if (leaves !== 'at once') leaveLater(item);
    fixture.componentInstance.shown.set('');
    await fixture.whenStable();
    expect(item.isConnected).toBe(leaves !== 'at once');
    expect(place.activeElement).toBe(findIn(place, '[role=menu]'));
    await new Promise((resolve) => setTimeout(resolve, LEAVE + 20));
    expect(item.isConnected).toBe(false);
    const down = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    findIn(place, '[role=menu]').dispatchEvent(down);
    await fixture.whenStable();
    expect(place.activeElement).toBe(findIn(place, '[role=menuitem]', 'Last'));
  });
});
