// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_RENDERS, follows, reads, renderOnServer, textOf } from './loading-fixtures';

describe('the loading adapters on the server', () => {
  beforeEach(() => {
    follows.count = 0;
    reads.length = 0;
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('has no window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders every Promise as pending and follows none', async () => {
    const html = await renderOnServer();
    for (const render of FIRST_RENDERS) expect(html).toContain(`<p id="${render.key}">${textOf(render)}</p>`);
    expect(follows.count).toBe(0);
  });

  it('creates no description, no live region and no timer of the announcer', async () => {
    const timeout = vi.spyOn(globalThis, 'setTimeout');
    const html = await renderOnServer();
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('city-loading');
    expect(html).not.toContain('aria-describedby');
    expect(html).not.toContain('aria-live');
    expect(timeout.mock.calls.filter(([, delay]) => delay === 1000)).toEqual([]);
    expect(reads).toEqual([]);
  });

  it('renders the default loading view and the override, and none for an empty override', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    const views = [...html.matchAll(/<loading-list[^>]*class="(\w+)"[^>]*>([\s\S]*?)<\/loading-list>/g)];
    expect(views.map(([, name]) => name)).toEqual(['default', 'own', 'empty']);
    expect(views[0]?.[2]).toContain('Loading…');
    expect(views[1]?.[2]).toContain('<b>Wait for the cities</b>');
    expect(views[1]?.[2]).not.toContain('Loading…');
    expect(views[2]?.[2]).not.toContain('loading-view');
  });
});
