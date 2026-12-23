import { Component, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckPopover, CckPopoverImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Two buttons; the second takes focus itself, by the hook of the popover or by its own mount. */
@Component({ selector: 'test-grid', template: `<button>prev</button><button #cell>cell</button>` })
class Grid {
  static useHook = false;
  readonly cell = viewChild.required<ElementRef<HTMLElement>>('cell');

  constructor() {
    const popover = inject(CckPopover);
    if (Grid.useHook)
      popover._openFocus.set(() => {
        this.cell().nativeElement.focus();
      });
  }
}

const imports = [...CckPopoverImports, Grid];
const template = `<button [cckPopoverTriggerFor]="popover">Open</button>
  <ng-template #popover><cck-popover-content aria-label="Cal"><test-grid /></cck-popover-content></ng-template>`;
/** Opens the popover and runs the two frames after it, on fake timers. */
async function pressOpen(): Promise<void> {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
  });
  screen.getByRole('button', { name: 'Open' }).click();
  await vi.advanceTimersByTimeAsync(100);
  screen.getByRole('dialog');
}

async function open(): Promise<void> {
  await render(template, { imports });
  await pressOpen();
}

describe('Popover open focus', () => {
  it('moves focus to the first tabbable element when no function is set', async () => {
    Grid.useHook = false;
    await open();
    expect(document.activeElement?.textContent).toBe('prev');
  });

  it('runs the function in place of that move and keeps focus there two frames later', async () => {
    Grid.useHook = true;
    await open();
    expect(document.activeElement?.textContent).toBe('cell');
  });

  it('is beaten by focus on mount alone', async () => {
    Grid.useHook = false;
    await render(
      `<button [cckPopoverTriggerFor]="popover">Open</button>
  <ng-template #popover><cck-popover-content aria-label="Cal"><test-grid-mount /></cck-popover-content></ng-template>`,
      { imports: [...CckPopoverImports, GridOnMount] },
    );
    await pressOpen();
    expect(document.activeElement?.textContent).toBe('prev');
  });
});

@Component({ selector: 'test-grid-mount', template: `<button>prev</button><button #cell>cell</button>` })
class GridOnMount {
  readonly cell = viewChild.required<ElementRef<HTMLElement>>('cell');

  constructor() {
    afterNextRender(() => {
      this.cell().nativeElement.focus();
    });
  }
}
