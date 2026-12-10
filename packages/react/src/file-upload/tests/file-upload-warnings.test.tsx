// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FILE_UPLOAD_NAME_WARNING, FILE_UPLOAD_NO_TRIGGER_WARNING } from '@cocokits/machines/file-upload';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { FileUpload } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';

let stub: FileInputStub;
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  cleanup();
  stub.restore();
  vi.restoreAllMocks();
});

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

async function warnings(ui: ReactElement): Promise<string[]> {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  render(<StrictMode>{ui}</StrictMode>);
  await nextFrame();
  await nextFrame();
  const texts = warn.mock.calls.map(([text]) => String(text));
  warn.mockRestore();
  return texts;
}

describe('FileUpload development warnings', () => {
  it('warns once for a root without a name', async () => {
    const texts = await warnings(
      <FileUpload.Root>
        <FileUpload.Trigger>Choose</FileUpload.Trigger>
      </FileUpload.Root>,
    );
    expect(texts).toEqual([FILE_UPLOAD_NAME_WARNING]);
  });

  it('warns once for a root with a dropzone and no trigger', async () => {
    const texts = await warnings(
      <FileUpload.Root aria-label="Files">
        <FileUpload.Dropzone>Drop</FileUpload.Dropzone>
      </FileUpload.Root>,
    );
    expect(texts).toEqual([FILE_UPLOAD_NO_TRIGGER_WARNING]);
  });

  it('does not warn for a named root with a trigger, also in a dropzone or named by a Label', async () => {
    expect(
      await warnings(
        <FileUpload.Root aria-label="Files">
          <FileUpload.Dropzone>
            <FileUpload.Trigger>Choose</FileUpload.Trigger>
          </FileUpload.Dropzone>
        </FileUpload.Root>,
      ),
    ).toEqual([]);
    expect(
      await warnings(
        <FormField label={<Label>Files</Label>}>
          <FileUpload.Root>
            <FileUpload.Trigger>Choose</FileUpload.Trigger>
          </FileUpload.Root>
        </FormField>,
      ),
    ).toEqual([]);
  });
});
