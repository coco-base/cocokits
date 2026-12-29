import { Component, TemplateRef, ViewContainerRef, inject, viewChild } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialog, CckDialogImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';
import { restoreTarget } from '../dialog-focus';
import { PLACES, findIn, type Place } from '../../tests/root-places';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.querySelectorAll('[data-place]').forEach((element) => {
    element.remove();
  });
});

/** A button in every root and in the page, from the page in: `target-0`, `target-1`. All have the class `target`. */
function place(modes: readonly ShadowRootMode[]): HTMLElement {
  let container = document.body.appendChild(document.createElement('div'));
  container.dataset.place = '';
  const addTarget = (level: number): void => {
    const target = container.appendChild(document.createElement('button'));
    target.id = `target-${String(level)}`;
    target.className = 'target';
  };
  addTarget(0);
  modes.forEach((mode, index) => {
    container = container
      .appendChild(document.createElement('div'))
      .attachShadow({ mode })
      .appendChild(document.createElement('div'));
    addTarget(index + 1);
  });
  return container.appendChild(document.createElement('div'));
}
/** The focused element of the root of the button with this level. */
function focusedAt(app: HTMLElement, level: number, depth: number): string | undefined {
  let root = app.getRootNode() as Place;
  for (let at = depth; at > level; at--) root = (root as ShadowRoot).host.getRootNode() as Place;
  return root.activeElement?.id;
}

const TEMPLATE = `<span><button id="trigger" [cckDialogTriggerFor]="content" [restoreFocus]="restore">Open</button></span>
  <ng-template #content><dialog cckDialogContent aria-label="Edit"><button cckDialogClose>Close</button></dialog></ng-template>`;

/** Renders the template and moves the app into roots in each other. */
async function show(modes: readonly ShadowRootMode[], restore: string): Promise<HTMLElement> {
  const { fixture } = await render(TEMPLATE, { imports: [...CckDialogImports], componentProperties: { restore } });
  const app = place(modes);
  app.append(fixture.nativeElement as HTMLElement);
  return app;
}
async function openAndClose(app: HTMLElement, whileOpen?: () => void): Promise<void> {
  const root = app.getRootNode() as Place;
  const trigger = findIn(root, '#trigger');
  trigger.focus();
  trigger.click();
  await vi.waitFor(() => {
    expect(root.activeElement?.textContent).toBe('Close');
  });
  whileOpen?.();
  findIn(root, 'dialog button').click();
  await vi.waitFor(() => {
    expect(root.querySelector('dialog')).toBeNull();
  });
}

describe.each(PLACES)('restoreFocus with a selector in roots $modes', ({ modes }) => {
  const depth = modes.length;

  it('takes the closest match around the trigger', async () => {
    const app = await show(modes, '.target');
    await openAndClose(app);
    await vi.waitFor(() => {
      expect(focusedAt(app, depth, depth)).toBe(`target-${String(depth)}`);
    });
  });

  it.each(modes.map((_mode, level) => level))('goes out to the match at level %i', async (level) => {
    const app = await show(modes, `#target-${String(level)}`);
    await openAndClose(app);
    await vi.waitFor(() => {
      expect(focusedAt(app, level, depth)).toBe(`target-${String(level)}`);
    });
  });

  it('takes the match when the trigger left the page while the dialog was open', async () => {
    const app = await show(modes, '.target');
    await openAndClose(app, () => {
      findIn(app.getRootNode() as Place, '#trigger').remove();
    });
    await vi.waitFor(() => {
      expect(focusedAt(app, depth, depth)).toBe(`target-${String(depth)}`);
    });
  });
});

@Component({
  imports: [...CckDialogImports],
  template: `<button id="trigger" (click)="open()">Open</button>
    <ng-template #content><button cckDialogClose>Close</button></ng-template>`,
})
class ServicePage {
  private readonly dialogs = inject(CckDialog);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly content = viewChild.required<TemplateRef<unknown>>('content');

  open(): void {
    const { viewContainerRef } = this;
    this.dialogs.open(this.content(), { ariaLabel: 'Edit', restoreFocus: '.target', viewContainerRef });
  }
}

describe.each(PLACES)('restoreFocus with a selector of the service in roots $modes', ({ modes }) => {
  it('takes the closest match around the opener', async () => {
    const { fixture } = await render(ServicePage);
    const app = place(modes);
    app.append(fixture.nativeElement as HTMLElement);
    await openAndClose(app);
    await vi.waitFor(() => {
      expect(focusedAt(app, modes.length, modes.length)).toBe(`target-${String(modes.length)}`);
    });
  });
});

it('searches the document when the opener is a link that has left it', () => {
  const save = document.body.appendChild(document.createElement('button'));
  save.id = 'save';
  // A link has a `host` as a shadow root has, the one of its address.
  const gone = document.createElement('a');
  gone.href = '/x';
  const find = restoreTarget('#save', document, gone, document.body);
  expect(typeof find === 'function' && find()).toBe(save);
  save.remove();
});
