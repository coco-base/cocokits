import { Component, type ApplicationRef } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import { bootstrapOnClient, renderOnServer } from './server-fixtures';
import { CckMessageDialogImports } from '../index';
import { must } from './fixtures';

@Component({
  selector: 'app-root',
  imports: [CckMessageDialogImports],
  template: `<button type="button">Open</button>
    <ng-template cckConfirmDialog title="Delete?" description="Gone." [open]="open" />`,
})
class Root {
  protected readonly open = true;
}

describe('message dialog hydration', () => {
  const apps: ApplicationRef[] = [];
  beforeEach(stubOverlayApis);
  afterEach(() => {
    for (const app of apps.splice(0)) app.destroy();
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('style');
    vi.restoreAllMocks();
  });

  it('server markup holds no dialog, hydration logs no problem, then the dialog opens', async () => {
    document.body.innerHTML = '<app-root></app-root>';
    const html = await renderOnServer(Root);
    expect(html).not.toContain('<dialog');
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const problems: unknown[][] = [];
    vi.spyOn(console, 'error').mockImplementation((...args) => problems.push(args));
    vi.spyOn(console, 'warn').mockImplementation((...args) => problems.push(args));
    const logs: unknown[][] = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => logs.push(args));
    const app = await bootstrapOnClient(true, Root);
    apps.push(app);
    await app.whenStable();
    expect(logs.some(([m]) => String(m).startsWith('Angular hydrated'))).toBe(true);
    expect(problems).toEqual([]);
    await vi.waitFor(() => {
      expect(must(document.querySelector<HTMLDialogElement>('dialog')).open).toBe(true);
    });
  });
});
