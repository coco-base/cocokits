import { Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { fireEvent, render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import { CckTooltip, CckTooltipImports, CCK_TOOLTIP_CONFIG } from '../index';
import { placedAt, stubGeometry, stubOverlayApis } from './overlay-stubs';
import { closed, opened } from './queries';

@Component({
  imports: [...CckTooltipImports],
  template: ` <button cckTooltip="Copy link" [cckTooltipPositionAtOrigin]="atOrigin()" id="host">Copy</button> `,
})
class Host {
  readonly tooltip = viewChild.required(CckTooltip);
  readonly atOrigin = signal<boolean | undefined>(true);
}

function enter(element: Element, x: number, y: number): void {
  const event = new MouseEvent('pointerenter', { clientX: x, clientY: y });
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  fireEvent(element, event);
}

const host = (): HTMLElement => {
  const element = document.getElementById('host');
  if (!element) throw new Error('the host is not rendered');
  return element;
};

describe('Tooltip positionAtOrigin', () => {
  beforeEach(() => {
    stubOverlayApis();
    stubGeometry();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('places a pointer-opened tooltip against the point where the pointer entered', async () => {
    await render(Host);
    enter(host(), 40, 60);
    await opened();
    await placedAt(15, 40);
  });

  it('places a focus-opened tooltip against the trigger', async () => {
    await render(Host);
    fireEvent.focus(host());
    await opened();
    await placedAt(225, 280);
  });

  it('places show() without an origin against the trigger and show(0, point) against the point', async () => {
    const { fixture } = await render(Host);
    const tooltip = fixture.componentInstance.tooltip();
    tooltip.show(0);
    await opened();
    await placedAt(225, 280);
    tooltip.hide(0);
    await fixture.whenStable();
    await closed();
    tooltip.show(0, { x: 70, y: 90 });
    await opened();
    await placedAt(45, 70);
  });

  it('toggle takes the point', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.tooltip().toggle({ x: 130, y: 140 });
    await opened();
    await placedAt(105, 120);
  });

  it('ignores the pointer when the input is off', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.atOrigin.set(false);
    await fixture.whenStable();
    enter(host(), 40, 60);
    await opened();
    await placedAt(225, 280);
  });
});

describe('Tooltip positionAtOrigin default option', () => {
  beforeEach(() => {
    stubOverlayApis();
    stubGeometry();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('applies when the input is not set', async () => {
    const { fixture } = await render(Host, {
      providers: [
        provideZonelessChangeDetection(),
        { provide: CCK_TOOLTIP_CONFIG, useValue: { showDelay: 0, hideDelay: 0, positionAtOrigin: true } },
      ],
    });
    fixture.componentInstance.atOrigin.set(undefined);
    await fixture.whenStable();
    enter(host(), 110, 120);
    await opened();
    await placedAt(85, 100);
  });

  it('is overridden by the input', async () => {
    const { fixture } = await render(Host, {
      providers: [
        provideZonelessChangeDetection(),
        { provide: CCK_TOOLTIP_CONFIG, useValue: { showDelay: 0, hideDelay: 0, positionAtOrigin: true } },
      ],
    });
    fixture.componentInstance.atOrigin.set(false);
    await fixture.whenStable();
    enter(host(), 110, 120);
    await opened();
    await placedAt(225, 280);
  });
});
