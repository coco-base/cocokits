import type { ApplicationRef } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bootstrapOnClient, FIRST_RENDERS, renderOnServer, renders, rendersOf, textOf } from './loading-fixtures';
import { must } from './queries';

/** Markup without the hydration bookkeeping Angular adds. */
function normalized(root: Element): string {
  return root.innerHTML.replace(/\s+(?:ngh|jsaction)="[^"]*"/g, '').replace(/<!--[^>]*-->/g, '');
}

describe('hydration of the loading adapters', () => {
  const apps: ApplicationRef[] = [];

  afterEach(() => {
    for (const app of apps.splice(0)) app.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('renders the server state first, without a mismatch, and then follows the Promises', async () => {
    document.body.innerHTML = '<app-root></app-root>';
    const reference = await bootstrapOnClient(false);
    await reference.whenStable();
    const expected = normalized(must(document.querySelector('app-root')));
    reference.destroy();

    document.body.innerHTML = await renderOnServer();
    const serverTexts = FIRST_RENDERS.map(({ key }) => document.getElementById(key)?.textContent);
    expect(serverTexts).toEqual(FIRST_RENDERS.map(textOf));
    renders.clear();
    const problems: unknown[][] = [];
    vi.spyOn(console, 'error').mockImplementation((...args) => problems.push(args));
    vi.spyOn(console, 'warn').mockImplementation((...args) => problems.push(args));
    const logs: unknown[][] = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => logs.push(args));

    const app = await bootstrapOnClient(true);
    apps.push(app);
    await app.whenStable();

    expect(logs.some(([message]) => String(message).startsWith('Angular hydrated'))).toBe(true);
    expect(problems).toEqual([]);
    expect(FIRST_RENDERS.map(({ key }) => textOf(must(rendersOf(key)[0])))).toEqual(serverTexts);
    expect(document.getElementById('settled')?.textContent).toBe('data: Paris, loading: false, error: undefined');
    expect(document.getElementById('pending')?.textContent).toBe('data: undefined, loading: true, error: undefined');
    expect(normalized(must(document.querySelector('app-root')))).toBe(expected);
    expect(document.getElementById('city')?.getAttribute('aria-describedby')).toBe('city-loading');
    expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
  });
});
