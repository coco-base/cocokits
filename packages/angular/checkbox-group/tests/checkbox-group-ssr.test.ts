// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './ssr-fixtures';

describe('Checkbox group on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders data-required and data-invalid on the root of a required group with nothing checked', async () => {
    const html = await renderOnServer();
    const root = /<cck-checkbox-group\b[^>]*>/.exec(html)?.[0] ?? '';
    expect(root).toMatch(/\sdata-required(?=[\s>=])/);
    expect(root).toMatch(/\sdata-invalid(?=[\s>=])/);
    expect(root).not.toContain('="false"');
  });
});
