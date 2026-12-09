// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Example } from './fixtures';

describe('Collapsible on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders closed content hidden and empty, with the classes, state and ARIA', () => {
    const html = renderToString(<Example />);
    const button = /<button\b[^>]*aria-expanded[^>]*>/.exec(html)?.[0] ?? '';
    expect(button).toContain('class="cck-collapsible__trigger"');
    expect(button).toContain('aria-expanded="false"');
    expect(button).toContain('data-state="closed"');
    const id = /aria-controls="([^"]+)"/.exec(button)?.[1] ?? '';
    expect(id).not.toBe('');
    const content = /<div\b[^>]*class="cck-collapsible__content"[^>]*>/.exec(html)?.[0] ?? '';
    expect(content).toContain(`id="${id}"`);
    expect(content).toContain('hidden=""');
    expect(content).toContain('data-state="closed"');
    expect(html).toContain('class="cck-collapsible"');
    expect(html).toContain('class="cck-collapsible__indicator"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('Orders leave');
    expect(html).not.toContain('--collapsible-content');
  });

  it('renders open content with its children and no hidden', () => {
    const html = renderToString(<Example defaultOpen />);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('Orders leave');
    const content = /<div\b[^>]*class="cck-collapsible__content"[^>]*>/.exec(html)?.[0] ?? '';
    expect(content).not.toContain('hidden');
    expect(content).toContain('data-state="open"');
    expect(html).not.toContain('--collapsible-content');
  });

  it('renders force-mounted closed content hidden, with its children', () => {
    const html = renderToString(<Example forceMount />);
    expect(html).toMatch(/<div\b[^>]*class="cck-collapsible__content"[^>]*hidden=""/);
    expect(html).toContain('Orders leave');
  });

  it('renders a disabled trigger with native disabled and data-disabled', () => {
    const html = renderToString(<Example disabled />);
    expect(html).toMatch(/<button\b(?=[^>]*\bdisabled=)(?=[^>]*data-disabled="")[^>]*aria-expanded/);
  });
});
