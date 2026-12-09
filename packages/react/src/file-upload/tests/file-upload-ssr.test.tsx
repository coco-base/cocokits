// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../../button';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { FileUpload } from '../index';

describe('FileUpload on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the root, the dropzone, the trigger and the empty input', () => {
    const html = renderToString(
      <FileUpload.Root aria-label="Files" name="docs" accept="image/*" multiple required>
        <FileUpload.Dropzone>
          <FileUpload.Trigger render={<Button>Choose</Button>} />
        </FileUpload.Dropzone>
      </FileUpload.Root>,
    );
    const root = /<div[^>]*class="cck-file-upload"[^>]*>/.exec(html)?.[0] ?? '';
    expect(root).toContain('role="group"');
    expect(root).toContain('data-required');
    expect(root).toContain('data-invalid');
    expect(root).not.toContain('data-filled');
    expect(html).toContain('class="cck-file-upload__dropzone"');
    expect(html).toContain('type="button"');
    const input = /<input[^>]*class="cck-file-upload__input"[^>]*>/.exec(html)?.[0] ?? '';
    for (const part of ['type="file"', 'tabindex="-1"', 'aria-hidden="true"', 'name="docs"', 'accept="image/*"']) {
      expect(input).toContain(part);
    }
    expect(html.indexOf('cck-file-upload__input')).toBeGreaterThan(html.indexOf('cck-file-upload__dropzone'));
  });

  it('gives the group the control id inside a field; the Label names it after mount', () => {
    const html = renderToString(
      <FormField id="docs" label={<Label>Attachments</Label>}>
        <FileUpload.Root>
          <FileUpload.Trigger>Choose</FileUpload.Trigger>
        </FileUpload.Root>
      </FormField>,
    );
    expect(html).toContain('id="docs-control"');
    expect(html).toContain('for="docs-control"');
  });
});
