import { Component, ViewContainerRef, inject } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckMessageDialog } from '../index';
import { stubOverlayApis } from './overlay-stubs';
import { PLACES, containerIn, findIn, type Place } from '../../tests/root-places';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.querySelectorAll('[data-place]').forEach((element) => {
    element.remove();
  });
});

@Component({ template: `<button id="opener" (click)="open()">Open</button><button id="target">Target</button>` })
class Page {
  private readonly dialogs = inject(CckMessageDialog);
  private readonly viewContainerRef = inject(ViewContainerRef);

  open(): void {
    const { viewContainerRef } = this;
    this.dialogs.alert({ title: 'Saved', description: 'Done.', restoreFocus: '#target', viewContainerRef });
  }
}

describe.each(PLACES)('restoreFocus with a selector in roots $modes', ({ modes }) => {
  it('moves the focus to the match in the root of the opener', async () => {
    const { fixture } = await render(Page);
    const container = containerIn(modes);
    container.append(fixture.nativeElement as HTMLElement);
    const root = container.getRootNode() as Place;
    const opener = findIn(root, '#opener');
    opener.focus();
    opener.click();
    await vi.waitFor(() => {
      findIn(root, 'dialog[open] .cck-message-dialog__confirm').click();
    });
    await vi.waitFor(() => {
      expect(root.activeElement?.id).toBe('target');
    });
  });
});
