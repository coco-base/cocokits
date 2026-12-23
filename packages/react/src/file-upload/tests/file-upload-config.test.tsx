// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { FileUploadConfigProvider, type FileUploadConfig } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';
import { Basic, file, fileInput, pick } from './fixtures';

let stub: FileInputStub;
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  cleanup();
  stub.restore();
});

interface Levels {
  readonly app?: FileUploadConfig;
  readonly outer?: FileUploadConfig;
  readonly nearest?: FileUploadConfig;
  readonly instance?: FileUploadConfig;
}

function Tree({ levels, onReject }: { readonly levels: Levels; readonly onReject: () => void }): ReactElement {
  return (
    <ConfigProvider fileUpload={levels.app}>
      <FileUploadConfigProvider {...levels.outer}>
        <FileUploadConfigProvider {...levels.nearest}>
          <Basic {...levels.instance} onReject={onReject} />
        </FileUploadConfigProvider>
      </FileUploadConfigProvider>
    </ConfigProvider>
  );
}

/** Picks a 10 byte file and says whether `maxSize` refused it. */
function refused(levels: Levels): boolean {
  const onReject = vi.fn();
  const { unmount } = render(<Tree levels={levels} onReject={onReject} />);
  pick([file('a.txt', 10)]);
  unmount();
  return onReject.mock.calls.length > 0;
}

describe('FileUpload config, maxSize from each level', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly expected: boolean }[] = [
    { name: 'no config: no limit', levels: {}, expected: false },
    { name: 'the app-wide key', levels: { app: { maxSize: 5 } }, expected: true },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { maxSize: 5 }, nearest: { maxSize: 50 } },
      expected: false,
    },
    {
      name: 'the nearest provider over the outer one',
      levels: { outer: { maxSize: 50 }, nearest: { maxSize: 5 } },
      expected: true,
    },
    {
      name: 'the outer provider when the nearest sets none',
      levels: { outer: { maxSize: 5 }, nearest: {} },
      expected: true,
    },
    {
      name: 'the instance over a provider',
      levels: { nearest: { maxSize: 5 }, instance: { maxSize: 50 } },
      expected: false,
    },
  ];
  it.each(rows)('$name', ({ levels, expected }) => {
    expect(refused(levels)).toBe(expected);
  });
});

describe('FileUpload config, multiple and accept', () => {
  it('multiple comes from the config and the instance wins', () => {
    const levels = (instance?: FileUploadConfig): Levels => ({
      nearest: { multiple: true },
      ...(instance && { instance }),
    });
    render(<Tree levels={levels()} onReject={() => undefined} />);
    expect(fileInput().multiple).toBe(true);
    cleanup();
    render(<Tree levels={levels({ multiple: false })} onReject={() => undefined} />);
    expect(fileInput().multiple).toBe(false);
  });

  it('is not multiple by default, and accept reaches the input', () => {
    render(<Tree levels={{ app: { accept: 'image/*' } }} onReject={() => undefined} />);
    expect(fileInput().multiple).toBe(false);
    expect(fileInput().accept).toBe('image/*');
  });
});
