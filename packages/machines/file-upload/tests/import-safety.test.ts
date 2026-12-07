import { describe, expect, it } from 'vitest';

describe('@cocokits/machines/file-upload import safety', () => {
  it('imports in node without window or document and has no side effects', async () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'FILE_UPLOAD_CONFIG_DEFAULTS',
      'FILE_UPLOAD_NAME_WARNING',
      'FILE_UPLOAD_NO_TRIGGER_WARNING',
      'checkFiles',
      'createFileDropzone',
      'fileUploadAnatomy',
      'fileUploadMeta',
      'getFileUploadProps',
      'writeInputFiles',
    ]);
  });
});
