import {
  Component,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
  type AfterViewInit,
  type Type,
} from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckDir } from '@cocokits/angular-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckDialogImports } from '@cocokits/angular/dialog';
import { CckMenuImports } from '@cocokits/angular/menu';
import { CckTooltip, CckTooltipImports } from '@cocokits/angular/tooltip';
import { CckPopoverImports, type PopoverChangeDetails } from '../index';
import { stubOverlayApis } from './overlay-stubs';

const imports = [...CckPopoverImports, ...CckTooltipImports, CckDir];

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

/** Lets the frames of the open focus run. */
const frames = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 0);
      });
    });
  });

/** An open Tooltip on a button inside an open Popover, both written by the page. */
@Component({
  imports,
  template: `
    <button>after</button>
    <button
      [cckPopoverTriggerFor]="popover"
      [(open)]="popoverOpen"
      (opened)="log.push('popover:' + $event.reason)"
      (closed)="log.push('popover:' + $event.reason)"
    >
      Share
    </button>
    <ng-template #popover>
      <cck-popover-content aria-label="Share link">
        <p>Anyone with the link can view.</p>
        <button [cckTooltipTriggerFor]="richTip">Copy</button>
        <ng-template #richTip
          ><cck-tooltip-content><span>Copy the link</span></cck-tooltip-content></ng-template
        >
      </cck-popover-content>
    </ng-template>
  `,
})
class Stack {
  readonly popoverOpen = signal(true);
  readonly tooltip = viewChild.required(CckTooltip);
  readonly log: string[] = [];

  constructor() {
    afterNextRender(() => {
      this.tooltip().show(0);
    });
  }
}

describe('Tooltip over a Popover', () => {
  it('closes both on a press outside, the tooltip first', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Stack);
    await screen.findByRole('tooltip');
    await user.click(screen.getByRole('button', { name: 'after' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(fixture.componentInstance.log).toEqual(['popover:outside-press']);
  });

  it('closes only the tooltip on a press inside the popover', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Stack);
    await screen.findByRole('tooltip');
    await user.click(screen.getByText('Anyone with the link can view.'));
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
    expect(screen.getByRole('dialog', { name: 'Share link' }).isConnected).toBe(true);
    expect(fixture.componentInstance.popoverOpen()).toBe(true);
    expect(fixture.componentInstance.log).toEqual([]);
  });
});

@Component({
  imports,
  template: `
    <div cckDir [dir]="dir()">
      <button [cckPopoverTriggerFor]="popover" [open]="true">Share</button>
      <ng-template #popover>
        <cck-popover-content aria-label="Share link" side="start">
          <button (click)="dir.set('rtl')">flip</button>
        </cck-popover-content>
      </ng-template>
    </div>
  `,
})
class Flip {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly details: (PopoverChangeDetails & { value: boolean })[] = [];
}

describe('Popover direction', () => {
  it('follows a dir change on the page while open', async () => {
    const user = userEvent.setup();
    await render(Flip);
    const content = await screen.findByRole('dialog', { name: 'Share link' });
    const host = content.closest('[popover="manual"]');
    expect(host?.getAttribute('dir')).toBe('ltr');
    await user.click(screen.getByRole('button', { name: 'flip' }));
    await waitFor(() => {
      expect(host?.getAttribute('dir')).toBe('rtl');
    });
    expect(content.getAttribute('data-side')).toBe('start');
  });
});

describe('Popover initial focus', () => {
  it('prefers a later [autofocus] element over the first tabbable', async () => {
    const user = userEvent.setup();
    await render(
      `<button [cckPopoverTriggerFor]="popover">Share</button>
      <ng-template #popover>
        <cck-popover-content aria-label="Share link"><button>first</button><button autofocus>second</button></cck-popover-content>
      </ng-template>`,
      { imports },
    );
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'second' }));
    });
  });
});

/** Takes the focus as soon as its view exists, before the overlay around it moves any focus. */
@Component({ selector: 'app-self-focus', template: `<input aria-label="Name" />` })
class SelfFocus implements AfterViewInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  ngAfterViewInit(): void {
    this.host.querySelector('input')?.focus();
  }
}

/** An inner Popover whose content focuses itself; the user opens it with its trigger, code opens it with `inner`. */
const INNER = `<button [cckPopoverTriggerFor]="more" [(open)]="inner">More</button>
  <ng-template #more><cck-popover-content aria-label="More"><app-self-focus /></cck-popover-content></ng-template>`;

/** What the three outer overlays share: their open state and what they report. */
@Component({ template: '' })
class Outer {
  readonly open = signal(true);
  readonly inner = signal(false);
  readonly closed: string[] = [];
}

@Component({
  imports: [...CckPopoverImports, SelfFocus],
  template: `<button>Outside</button>
    <button [cckPopoverTriggerFor]="outer" [(open)]="open" (closed)="closed.push($event.reason)">Panel</button>
    <ng-template #outer><cck-popover-content aria-label="Panel">${INNER}</cck-popover-content></ng-template>`,
})
class OuterPopover extends Outer {}

@Component({
  imports: [...CckPopoverImports, ...CckMenuImports, SelfFocus],
  template: `<button>Outside</button>
    <button [cckMenuTriggerFor]="outer" [(open)]="open" (closed)="closed.push($event.reason)">Panel</button>
    <ng-template #outer><cck-menu-content>${INNER}</cck-menu-content></ng-template>`,
})
class OuterMenu extends Outer {}

@Component({
  imports: [...CckPopoverImports, ...CckDialogImports, SelfFocus],
  template: `<button>Outside</button>
    <button [cckDialogTriggerFor]="outer" [modal]="false" [(open)]="open" (closed)="closed.push($event.reason)">
      Panel
    </button>
    <ng-template #outer><dialog cckDialogContent aria-label="Panel">${INNER}</dialog></ng-template>`,
})
class OuterDialog extends Outer {}

describe('A child that takes the focus as its Popover mounts', () => {
  const outers: { outer: string; host: Type<Outer>; reason: string }[] = [
    { outer: 'Popover', host: OuterPopover, reason: 'focus-out' },
    { outer: 'Menu', host: OuterMenu, reason: 'focus-out' },
    // A Dialog reports a focus that leaves it as a press outside.
    { outer: 'Dialog that is not modal', host: OuterDialog, reason: 'outside-press' },
  ];

  it.each(outers.flatMap((row) => ['the user', 'code'].map((by) => ({ ...row, by }))))(
    'keeps the outer $outer open when $by opens the inner one',
    async ({ host, by, reason }) => {
      const user = userEvent.setup();
      const { fixture } = await render(host);
      const { open, inner, closed } = fixture.componentInstance;
      const more = await screen.findByRole('button', { name: 'More' });
      // The outer overlay has moved the focus into itself before the inner one opens.
      await frames();
      if (by === 'code') inner.set(true);
      else await user.click(more);
      const input = await screen.findByRole('textbox', { name: 'Name' });
      await frames();
      expect(document.activeElement).toBe(input);
      expect([open(), inner(), closed]).toEqual([true, true, []]);
      screen.getByRole('button', { name: 'Outside' }).focus();
      await frames();
      expect([open(), inner(), closed]).toEqual([false, false, [reason]]);
    },
  );
});

describe('A Date picker in a Popover', () => {
  it('opens and focuses a day, and the Popover stays open', async () => {
    const user = userEvent.setup();
    const closed = vi.fn();
    await render(
      `<button [cckPopoverTriggerFor]="filter" (closed)="closed($event)">Filter</button>
      <ng-template #filter>
        <cck-popover-content aria-label="Filter"><cck-date-picker aria-label="Due" /></cck-popover-content>
      </ng-template>`,
      { imports: [...imports, ...CckDatePickerImports], componentProperties: { closed } },
    );
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await user.click(await screen.findByRole('button', { name: 'Open calendar' }));
    await frames();
    expect(document.activeElement?.classList).toContain('cck-calendar__cell-trigger');
    expect(screen.getByRole('dialog', { name: 'Filter' }).contains(document.activeElement)).toBe(false);
    expect(closed).not.toHaveBeenCalled();
  });
});

describe('A Popover trigger that removes itself as it opens', () => {
  it('leaves no layer behind: Escape still closes the outer Popover', async () => {
    const user = userEvent.setup();
    await render(
      `<button [cckPopoverTriggerFor]="outer">Panel</button>
      <ng-template #outer>
        <cck-popover-content aria-label="Panel">
          @if (shown()) {
            <button [cckPopoverTriggerFor]="inner" (click)="shown.set(false)">More</button>
          }
          <ng-template #inner><cck-popover-content aria-label="More">Text</cck-popover-content></ng-template>
        </cck-popover-content>
      </ng-template>`,
      { imports, componentProperties: { shown: signal(true) } },
    );
    await user.click(screen.getByRole('button', { name: 'Panel' }));
    await screen.findByRole('dialog', { name: 'Panel' });
    await user.click(screen.getByRole('button', { name: 'More' }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    });
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Panel' })).toBeNull();
    });
  });
});
