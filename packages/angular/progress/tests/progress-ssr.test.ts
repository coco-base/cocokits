// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

function element(html: string, id: string): string {
  return new RegExp(`<cck-progress id="${id}"[^>]*>.*?</cck-progress>`, 's').exec(html)?.[0] ?? '';
}

describe('Progress on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('fills the server HTML: name link, value, value text and the geometry variable', async () => {
    const one = element(await renderOnServer(), 'one');
    expect(one).toContain('role="progressbar"');
    expect(one).toContain('aria-labelledby="one-label"');
    expect(one).toContain('aria-valuenow="42"');
    expect(one).toContain('aria-valuetext="42%"');
    expect(one).toMatch(/style="--progress-percent:\s*42%/);
    expect(one).toMatch(/<cck-progress-label[^>]*id="one-label"/);
    expect(one).toMatch(/<cck-progress-value[^>]*aria-hidden="true"[^>]*>[^<]*42%/);
  });

  it('renders an indeterminate progress with no value attributes', async () => {
    const two = element(await renderOnServer(), 'two');
    expect(two).toContain('data-indeterminate');
    expect(two).not.toContain('aria-valuenow');
    expect(two).not.toContain('--progress-percent');
    expect(two).toContain('aria-label="Saving"');
    expect(two).not.toContain('aria-labelledby');
  });
});
