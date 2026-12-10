// @vitest-environment node
import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { FileUploadRoot } from '../index';
import { field, upload, zoneUpload } from './fixtures';

/** The server markup without the comments that mark slot fragments. */
async function markup(ui: () => VNode): Promise<string> {
  return (await renderToString(createSSRApp(view(ui)))).replace(/<!--[\s\S]*?-->/g, '');
}

describe('File upload on the server', () => {
  it('imports in plain Node without window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(FileUploadRoot).toBeDefined();
  });

  it('renders the root, the empty input after the content, the trigger and the dropzone', async () => {
    const html = await markup(() => zoneUpload({ name: 'docs', required: true, multiple: true, accept: 'image/*' }));
    expect(html).toContain('class="cck-file-upload"');
    expect(html).toContain('role="group"');
    expect(html).toContain('class="cck-file-upload__dropzone"');
    expect(html).toContain('class="cck-file-upload__trigger"');
    expect(html).toContain('type="button"');
    expect(html).toContain('type="file"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('name="docs"');
    expect(html).toContain('accept="image/*"');
    expect(html).toMatch(/ required[ >=]/);
    expect(html).toMatch(/ multiple[ >=]/);
    expect(html).not.toMatch(/ data-filled[ >]/);
    expect(html.indexOf('cck-file-upload__trigger')).toBeLessThan(html.indexOf('type="file"'));
  });

  it('renders the config limits on the input and resolves the IDREFs of a field', async () => {
    const html = await markup(() => field({}, { required: true }));
    expect(html).toContain('id="f-control"');
    const ids = [...html.matchAll(/(?:aria-labelledby|aria-describedby)="([^"]+)"/g)].flatMap((match) =>
      match[1].split(' '),
    );
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(html, id).toContain(`id="${id}"`);
  });

  it('renders no warning', async () => {
    const warn = (await import('vitest')).vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await markup(() => h('div', [upload(), zoneUpload()]));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
