import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialogImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';
import { dialogElement, settle } from './service-fixtures';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

describe('A dialog that the history of the browser closes', () => {
  it.each([
    { name: 'one step', steps: 1, closeOnNavigation: true, events: ['openChange false', 'closed close null'] },
    { name: 'two steps at once', steps: 2, closeOnNavigation: true, events: ['openChange false', 'closed close null'] },
    { name: 'closeOnNavigation is false', steps: 1, closeOnNavigation: false, events: [] },
  ])('sends `closed` once with the reason `close`: $name', async ({ steps, closeOnNavigation, events }) => {
    const log: string[] = [];
    await render(
      `<ng-template
        cckDialog
        [open]="true"
        [closeOnNavigation]="closeOnNavigation"
        (openChange)="log.push('openChange ' + $event)"
        (closed)="log.push('closed ' + $event.reason + ' ' + $event.event)"
      >
        <dialog cckDialogContent aria-label="Edit"><button cckDialogClose>Close</button></dialog>
      </ng-template>`,
      {
        imports: [...CckDialogImports],
        routes: [{ path: '**', children: [] }],
        componentProperties: { closeOnNavigation, log },
      },
    );
    await dialogElement();
    const location = TestBed.inject(Location);
    for (const path of ['/one', '/two', '/three']) location.go(path);
    for (let step = 0; step < steps; step += 1) location.back();
    await settle();
    expect(log).toEqual(events);
  });
});
