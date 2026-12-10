// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../../button';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { FileUpload } from '../index';

const cases: readonly [string, ReactElement][] = [
  [
    'empty',
    <FileUpload.Root aria-label="Files">
      <FileUpload.Trigger render={<Button>Choose</Button>} />
    </FileUpload.Root>,
  ],
  [
    'with a dropzone, a name, accept and required',
    <FileUpload.Root aria-label="Files" name="docs" accept="image/*" multiple required>
      <FileUpload.Dropzone>
        <FileUpload.Trigger>Choose</FileUpload.Trigger>
      </FileUpload.Dropzone>
    </FileUpload.Root>,
  ],
  [
    'disabled and read-only',
    <FileUpload.Root aria-label="Files" disabled readOnly>
      <FileUpload.Trigger>Choose</FileUpload.Trigger>
    </FileUpload.Root>,
  ],
  [
    'in a field',
    <FormField id="f" label={<Label>Files</Label>}>
      <FileUpload.Root>
        <FileUpload.Trigger>Choose</FileUpload.Trigger>
      </FileUpload.Root>
    </FormField>,
  ],
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('FileUpload hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', (_name, ui) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    // Inside a field the Label names the group after mount, so the compared markup leaves that attribute out.
    const group = (): string | undefined =>
      host.querySelector('.cck-file-upload')?.outerHTML.replace(' aria-labelledby="f-label"', '');
    const before = group();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(group()).toBe(before);
    expect(before).toBeDefined();
  });
});
