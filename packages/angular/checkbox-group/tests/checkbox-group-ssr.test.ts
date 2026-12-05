// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { FormStateRoot, renderOnServer } from './ssr-fixtures';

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

  it('renders touched and submitted on the field and leaks no attribute to the root', async () => {
    const html = await renderOnServer(FormStateRoot);
    const field = /<cck-form-field\b[^>]*>/.exec(html)?.[0] ?? '';
    const root = /<cck-checkbox-group\b[^>]*>/.exec(html)?.[0] ?? '';
    expect(field).toMatch(/\sdata-touched(?=[\s>=])/);
    expect(field).toMatch(/\sdata-submitted(?=[\s>=])/);
    expect(root).not.toMatch(/\s(touched|submitted)(?=[\s>=])/);
  });
});
