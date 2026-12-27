import { Component, ElementRef, NgZone, afterNextRender, inject, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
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

describe('Popover after close', () => {
  const button = (): HTMLElement => screen.getByRole('button', { name: 'Open' });

  /** Opens the popover with a function that records what has the focus when it runs, and whether it runs in the zone. */
  async function setup() {
    Grid.useHook = false;
    const { fixture, debugElement } = await render(template, { imports });
    const afterClose = vi.fn<(focused: string | undefined, inZone: boolean) => void>();
    let depth = 0;
    vi.spyOn(TestBed.inject(NgZone), 'run').mockImplementation((fn) => {
      depth += 1;
      try {
        return fn();
      } finally {
        depth -= 1;
      }
    });
    const popover = debugElement.query(By.directive(CckPopover)).injector.get(CckPopover);
    popover._afterClose.set(() => {
      afterClose(document.activeElement?.textContent, depth > 0);
    });
    await pressOpen();
    return { fixture, afterClose };
  }

  it('runs the function once, in the zone, after the focus is back on the trigger', async () => {
    const { fixture, afterClose } = await setup();
    button().click();
    fixture.detectChanges();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(afterClose).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(afterClose.mock.calls).toEqual([['Open', true]]);
  });

  it('does not run it when the popover is destroyed before the focus is back', async () => {
    const { fixture, afterClose } = await setup();
    button().click();
    fixture.detectChanges();
    fixture.destroy();
    await vi.advanceTimersByTimeAsync(100);
    expect(afterClose).not.toHaveBeenCalled();
  });

  it('does not run it when the popover is open again', async () => {
    const { fixture, afterClose } = await setup();
    button().click();
    fixture.detectChanges();
    button().click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(100);
    screen.getByRole('dialog');
    expect(afterClose).not.toHaveBeenCalled();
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
