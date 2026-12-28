import { Component, afterNextRender, signal, viewChild } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckMenuImports } from '@cocokits/angular/menu';
import { CckTooltip, CckTooltipImports } from '@cocokits/angular/tooltip';
import { CckPopoverImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

const settle = async (): Promise<void> => {
  for (let turn = 0; turn < 6; turn += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(() => setTimeout(resolve, 0));
    });
  }
};

const INNER = `
  <button [cckPopoverTriggerFor]="inner" [(open)]="innerOpen">More</button>
  <ng-template #inner>
    <cck-popover-content aria-label="Inner"><button>inside</button></cck-popover-content>
  </ng-template>
`;

@Component({
  imports: [...CckPopoverImports],
  template: `
    <button [cckPopoverTriggerFor]="outer" [(open)]="outerOpen">Share</button>
    <ng-template #outer>
      <cck-popover-content aria-label="Outer"><button>first</button>${INNER}</cck-popover-content>
    </ng-template>
  `,
})
class InPopover {
  readonly outerOpen = signal(true);
  readonly innerOpen = signal(true);
}

@Component({
  imports: [...CckPopoverImports, ...CckMenuImports],
  template: `
    <button [cckMenuTriggerFor]="outer" [(open)]="outerOpen">Actions</button>
    <ng-template #outer>
      <cck-menu-content><button cckMenuItem>first</button>${INNER}</cck-menu-content>
    </ng-template>
  `,
})
class InMenu {
  readonly outerOpen = signal(true);
  readonly innerOpen = signal(true);
}

@Component({
  imports: [...CckPopoverImports, ...CckTooltipImports],
  template: `
    <button [cckPopoverTriggerFor]="outer" [(open)]="open">Share</button>
    <ng-template #outer>
      <cck-popover-content aria-label="Outer">
        <button>first</button>
        <button [cckTooltipTriggerFor]="tip">Copy</button>
        <ng-template #tip><cck-tooltip-content>Copy the link</cck-tooltip-content></ng-template>
      </cck-popover-content>
    </ng-template>
  `,
})
class WithTooltip {
  readonly open = signal(true);
  readonly tooltip = viewChild.required(CckTooltip);

  constructor() {
    // After the inputs of the tooltip are set, and before the frame of the opening focus.
    afterNextRender(() => {
      setTimeout(() => {
        this.tooltip().show(0);
      });
    });
  }
}

describe('an inner Popover that is open from the start', () => {
  it.each([
    ['Popover', InPopover],
    ['Menu', InMenu],
  ])('keeps the focus and stays open in a %s', async (_, page) => {
    const { fixture } = await render<InPopover | InMenu>(page);
    await settle();
    expect(screen.getByText('inside')).toBe(document.activeElement);
    expect(fixture.componentInstance.innerOpen()).toBe(true);
    expect(fixture.componentInstance.outerOpen()).toBe(true);
  });
});

it('moves the focus into a Popover with an open Tooltip in it', async () => {
  await render(WithTooltip);
  await settle();
  expect(screen.getByText('first')).toBe(document.activeElement);
});
