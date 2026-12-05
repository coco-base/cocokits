import { Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckPopoverImports } from '@cocokits/angular/popover';
import { tooltipAnatomy } from '@cocokits/machines/tooltip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTooltipImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

const content = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${tooltipAnatomy.classes.content}[data-state="open"]`);
const shown = (): Promise<HTMLElement> =>
  waitFor(() => {
    const element = content();
    if (!element) throw new Error('no shown tooltip');
    return element;
  });
const gone = (): Promise<void> =>
  waitFor(() => {
    expect(content()).toBeNull();
  });

@Component({
  imports: [...CckTooltipImports],
  template: `<button cckTooltip="Copy link" [(cckTooltipOpen)]="open" [cckTooltipDisabled]="disabled()">Copy</button>`,
})
class TextHost {
  readonly open = signal(false);
  readonly disabled = signal(false);
}

@Component({
  imports: [...CckTooltipImports],
  template: `
    <button [cckTooltipTriggerFor]="tip" [(cckTooltipOpen)]="open">Save</button>
    <ng-template #tip><cck-tooltip-content>Save the draft</cck-tooltip-content></ng-template>
  `,
})
class TemplateHost {
  readonly open = signal(false);
}

@Component({
  imports: [...CckTooltipImports, ...CckPopoverImports],
  template: `
    <button [cckPopoverTriggerFor]="panel" [(open)]="popoverOpen" cckTooltip="Share" [(cckTooltipOpen)]="tipOpen">
      Share
    </button>
    <ng-template #panel><cck-popover-content aria-label="Panel">Body</cck-popover-content></ng-template>
  `,
})
class PopoverHost {
  readonly popoverOpen = signal(false);
  readonly tipOpen = signal(false);
}

describe('Tooltip open model', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  for (const [form, host, text] of [
    ['cckTooltip', TextHost, 'Copy link'],
    ['cckTooltipTriggerFor', TemplateHost, 'Save the draft'],
  ] as const) {
    describe(form, () => {
      it('shows and hides when the parent sets the model', async () => {
        const { fixture } = await render(host);
        fixture.componentInstance.open.set(true);
        expect((await shown()).textContent.trim()).toBe(text);
        fixture.componentInstance.open.set(false);
        await gone();
      });

      it('writes the model when the tooltip opens and closes itself', async () => {
        const user = userEvent.setup();
        const { fixture } = await render(host);
        await user.tab();
        await shown();
        expect(fixture.componentInstance.open()).toBe(true);
        await user.keyboard('{Escape}');
        await gone();
        expect(fixture.componentInstance.open()).toBe(false);
      });
    });
  }

  it('starts open when the model starts true', async () => {
    const { fixture } = await render(TextHost, { componentProperties: { open: signal(true) } });
    await shown();
    expect(fixture.componentInstance.open()).toBe(true);
  });

  it('never opens while disabled, and closes when disabled turns on', async () => {
    const { fixture } = await render(TextHost);
    fixture.componentInstance.disabled.set(true);
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(content()).toBeNull();
    expect(fixture.componentInstance.open()).toBe(false);
    fixture.componentInstance.disabled.set(false);
    fixture.componentInstance.open.set(true);
    await shown();
    fixture.componentInstance.disabled.set(true);
    await gone();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('keeps show() and hide() working and writes the model', async () => {
    @Component({
      imports: [...CckTooltipImports],
      template: `
        <button cckTooltip="Copy link" #tip="cckTooltip" [(cckTooltipOpen)]="open">C</button>
        <button type="button" (click)="tip.show(0)">Show</button>
        <button type="button" (click)="tip.hide(0)">Hide</button>
      `,
    })
    class Calls {
      readonly open = signal(false);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Calls);
    await user.click(screen.getByRole('button', { name: 'Show' }));
    expect(fixture.componentInstance.open()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Hide' }));
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('does not cross-talk with the open model of a popover on the same button', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(PopoverHost);
    fixture.componentInstance.tipOpen.set(true);
    await shown();
    expect(fixture.componentInstance.popoverOpen()).toBe(false);
    fixture.componentInstance.tipOpen.set(false);
    await gone();
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await screen.findByRole('dialog', { name: 'Panel' });
    expect(fixture.componentInstance.popoverOpen()).toBe(true);
    expect(fixture.componentInstance.tipOpen()).toBe(false);
  });
});
