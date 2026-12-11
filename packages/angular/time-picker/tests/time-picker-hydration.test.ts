import type { ApplicationRef } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrapOnClient, renderOnServer } from './time-picker-ssr-fixtures';
import { must, stubOverlay } from './fixtures';

const normalized = (root: Element): string =>
  root.innerHTML
    .replace(/\s+(?:ngh|jsaction|value)="[^"]*"/g, '')
    .replace(/<!--[^>]*-->/g, '')
    .replace(/\s+aria-controls="[^"]*"/g, '')
    .replace(/\s+aria-expanded="[^"]*"/g, '')
    .replace(/\s+data-state="[^"]*"/g, '');

describe('Time picker hydration', () => {
  const apps: ApplicationRef[] = [];
  beforeEach(() => {
    stubOverlay();
  });
  afterEach(() => {
    for (const app of apps.splice(0)) app.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('hydrates the server markup, with the list shown after hydration, and logs no problem', async () => {
    const html = await renderOnServer();
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const problems: unknown[][] = [];
    for (const method of ['error', 'warn'] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        problems.push(args);
      });
    }
    const logs: unknown[][] = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => {
      logs.push(args);
    });
    const app = await bootstrapOnClient(true);
    apps.push(app);
    await app.whenStable();
    expect(logs.some(([m]) => String(m).startsWith('Angular hydrated'))).toBe(true);
    expect(normalized(must(document.querySelector('app-root')))).toContain('cck-time-picker__segment');
    expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(1);
    expect(problems).toEqual([]);
  });
});
