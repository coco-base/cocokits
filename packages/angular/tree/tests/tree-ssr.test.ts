import type { ApplicationRef } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { must } from './queries';
import { CascadeRoot, bootstrapOnClient, renderOnServer } from './ssr-fixtures';

/** Markup without the hydration and event-replay bookkeeping Angular adds. */
function normalized(root: Element): string {
  return root.innerHTML.replace(/\s+(?:ngh|jsaction)="[^"]*"/g, '').replace(/<!--[^>]*-->/g, '');
}

describe('Tree on the server and in hydration', () => {
  const apps: ApplicationRef[] = [];
  afterEach(() => {
    for (const app of apps.splice(0)) app.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('renders the visible items with their ARIA state and one tab stop', async () => {
    const html = await renderOnServer();
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const items = [...document.querySelectorAll('[role="treeitem"]')];
    expect(items.map((own) => own.getAttribute('aria-level'))).toEqual(['1', '2', '2', '1', '1', '1']);
    expect(document.querySelector('[id$="-item-src"]')?.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('[id$="-item-later"]')?.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('[id$="-item-docs"]')?.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(document.querySelector('[id$="-item-docs"]')?.getAttribute('tabindex')).toBe('0');
  });

  it('hydrates to the first client render and logs nothing', async () => {
    document.body.innerHTML = '<app-root></app-root>';
    const reference = await bootstrapOnClient(false);
    await reference.whenStable();
    const first = normalized(must(document.querySelector('app-root')));
    reference.destroy();
    document.body.innerHTML = '';

    const html = await renderOnServer();
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const problems: unknown[][] = [];
    for (const method of ['error', 'warn'] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        problems.push(args);
      });
    }
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const app = await bootstrapOnClient(true);
    apps.push(app);
    await app.whenStable();
    expect(problems).toEqual([]);
    expect(normalized(must(document.querySelector('app-root')))).toBe(first);
  });

  it('renders an indeterminate open folder with aria-checked mixed and data-indeterminate', async () => {
    const html = await renderOnServer(CascadeRoot);
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const folder = document.querySelector('[id$="-item-src"]');
    expect(folder?.getAttribute('aria-checked')).toBe('mixed');
    expect(folder?.hasAttribute('data-indeterminate')).toBe(true);
  });
});
