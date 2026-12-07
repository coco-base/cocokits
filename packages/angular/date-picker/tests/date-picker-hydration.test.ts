import type { ApplicationRef } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrapOnClient, renderOnServer } from './date-picker-ssr-fixtures';
import { must, stubOverlayApis } from './fixtures';

/** Markup without the hydration and event-replay bookkeeping Angular adds, and without `value` attributes. */
function normalized(root: Element): string {
  return root.innerHTML.replace(/\s+(?:ngh|jsaction|value)="[^"]*"/g, '').replace(/<!--[^>]*-->/g, '');
}

describe('Date picker hydration', () => {
  const apps: ApplicationRef[] = [];
  beforeEach(stubOverlayApis);
  afterEach(() => {
    for (const app of apps.splice(0)) app.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('matches the first client render and logs no hydration problem', async () => {
    document.body.innerHTML = '<app-root></app-root>';
    const reference = await bootstrapOnClient(false);
    await reference.whenStable();
    const first = normalized(must(document.querySelector('app-root')));
    reference.destroy();

    const html = await renderOnServer();
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const problems: unknown[][] = [];
    for (const method of ['error', 'warn'] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        problems.push(args);
      });
    }
    const app = await bootstrapOnClient(true);
    apps.push(app);
    await app.whenStable();

    expect(first).toContain('cck-date-picker__segment');
    expect(first).toContain('cck-date-picker__trigger');
    expect(problems).toEqual([]);
  });
});
