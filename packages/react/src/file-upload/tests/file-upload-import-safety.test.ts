// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/file-upload import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace, the parts and the config', async () => {
    expect(typeof document).toBe('undefined');
    expect(typeof DataTransfer).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'FileUpload',
      'FileUploadConfigProvider',
      'FileUploadDropzone',
      'FileUploadRoot',
      'FileUploadTrigger',
    ]);
    expect(entry.FileUpload.Root).toBe(entry.FileUploadRoot);
    expect(entry.FileUpload.Trigger).toBe(entry.FileUploadTrigger);
    expect(entry.FileUpload.Dropzone).toBe(entry.FileUploadDropzone);
    expect(
      [entry.FileUploadRoot, entry.FileUploadTrigger, entry.FileUploadDropzone].map((part) => part.displayName),
    ).toEqual(['FileUpload.Root', 'FileUpload.Trigger', 'FileUpload.Dropzone']);
  });
});
