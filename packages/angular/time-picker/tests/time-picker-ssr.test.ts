// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { EmptyRoot, renderOnServer } from './time-picker-ssr-fixtures';

describe('Time picker on the server', () => {
  it('renders the group, segments and trigger, the hidden input, and no list', async () => {
    expect(typeof window).toBe('undefined');
    const html = await renderOnServer();
    expect(html).toContain('cck-time-picker__field');
    expect(html).toContain('cck-time-picker__segment');
    expect(html).toContain('cck-time-picker__trigger');
    expect(html).toMatch(/<input\b[^>]*value="14:35"[^>]*name="at"|<input\b[^>]*name="at"[^>]*value="14:35"/);
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('aria-controls');
  });

  it('renders a picker without an option as closed, also when it starts open', async () => {
    const html = await renderOnServer(EmptyRoot);
    expect(html).toContain('data-state="closed"');
    expect(html).not.toContain('data-state="open"');
    expect(html).not.toContain('aria-expanded="true"');
  });
});
