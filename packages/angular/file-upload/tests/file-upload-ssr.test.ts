// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './file-upload-ssr-fixtures';

/** The attributes of every opening tag whose name matches, as a name to value map. */
function tags(html: string, tag: string): Record<string, string | undefined>[] {
  return [...html.matchAll(new RegExp(`<${tag}(?=[\\s>])([^>]*)>`, 'g'))].map((match) =>
    Object.fromEntries([...match[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2]])),
  );
}

describe('File upload on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the roots as groups, named by the Label and by aria-label, with the facts', async () => {
    const html = await renderOnServer();
    const roots = tags(html, 'cck-file-upload');
    expect(roots).toHaveLength(2);
    const [inField, own] = roots;
    expect(inField.role).toBe('group');
    expect(inField['aria-labelledby']).toBeDefined();
    expect(html).toContain(`id="${inField['aria-labelledby'] ?? ''}"`);
    expect(inField['data-required']).toBeDefined();
    expect(inField['data-invalid']).toBeDefined();
    expect(inField['data-filled']).toBeUndefined();
    expect(own['aria-label']).toBe('Photos');
    expect(own['data-disabled']).toBeDefined();
  });

  it('renders the empty hidden input after the content, with the native attributes', async () => {
    const html = await renderOnServer();
    const inputs = tags(html, 'input').filter((input) => input.type === 'file');
    expect(inputs).toHaveLength(2);
    expect(inputs[0]).toMatchObject({ name: 'docs', accept: 'image/*,.pdf', tabindex: '-1', 'aria-hidden': 'true' });
    expect(inputs[0].required).toBeDefined();
    expect(inputs[0].multiple).toBeDefined();
    expect(inputs[1].disabled).toBeDefined();
    expect(html.indexOf('Browse')).toBeLessThan(html.indexOf('cck-file-upload__input'));
  });

  it('renders the dropzone without drag attributes, and the triggers as native buttons', async () => {
    const html = await renderOnServer();
    const [zone] = tags(html, 'cck-file-upload-dropzone');
    expect(zone.class).toBe('cck-file-upload__dropzone');
    expect(zone['data-dragging']).toBeUndefined();
    const triggers = tags(html, 'button').filter((button) => button.class?.includes('cck-file-upload__trigger'));
    expect(triggers.map((trigger) => [trigger.type, trigger.disabled !== undefined])).toEqual([
      ['button', false],
      ['button', true],
    ]);
  });
});
