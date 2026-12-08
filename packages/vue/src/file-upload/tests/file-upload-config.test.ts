// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LEVELS, setAt, withLevels, type KeyCase } from '../../internal/tests/config-levels';
import { mountView } from '../../internal/tests/mount-helpers';
import { provideFileUploadConfig, type FileUploadConfig } from '../index';
import { installFileInputStub, makeFile } from './file-input-stub';
import { bound, inputOf, namesOf, upload } from './fixtures';

const user = userEvent.setup({ applyAccept: false });

let stub: { restore(): void };
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  cleanup();
  stub.restore();
});

/** A pick of a png of 5, a pdf of 20 and a text of 50 bytes; the names that stay in the value. */
async function kept(instance: Record<string, unknown>, config: ReturnType<typeof setAt>, key: string): Promise<string> {
  const { files, props } = bound();
  mountView(
    withLevels<FileUploadConfig>({
      componentKey: 'fileUpload',
      provide: provideFileUploadConfig,
      app: config.app === undefined ? undefined : { [key]: config.app },
      provider: config.provider === undefined ? undefined : { [key]: config.provider },
      content: () => upload({ ...props(), multiple: key === 'multiple' ? undefined : true, ...instance }),
    }),
  );
  await user.upload(inputOf(), [
    makeFile('a', 'image/png', 5),
    makeFile('b', 'application/pdf', 20),
    makeFile('c', 'text/plain', 50),
  ]);
  return namesOf(files.value).join();
}

const cases: readonly KeyCase<unknown>[] = [
  {
    key: 'maxSize',
    values: { app: 30, provider: 10, instance: 100 },
    expected: { default: 'a,b,c', 'app-wide': 'a,b', 'per-component': 'a', instance: 'a,b,c' },
  },
  {
    key: 'multiple',
    values: { app: true, provider: false, instance: true },
    expected: { default: 'a', 'app-wide': 'a,b,c', 'per-component': 'a', instance: 'a,b,c' },
  },
  {
    key: 'maxFiles',
    values: { app: 2, provider: 1, instance: 3 },
    expected: { default: 'a,b,c', 'app-wide': 'a,b', 'per-component': 'a', instance: 'a,b,c' },
  },
  {
    key: 'accept',
    values: { app: 'application/pdf', provider: 'image/png', instance: 'text/plain' },
    expected: { default: 'a,b,c', 'app-wide': 'b', 'per-component': 'a', instance: 'c' },
  },
];

describe('File upload config levels', () => {
  describe.each(cases)('$key', ({ key, values, expected }) => {
    it.each(LEVELS)('reads the value of the %s level', async (level) => {
      const set = setAt(level, values);
      const instance = set.instance === undefined ? {} : { [key]: set.instance };
      expect(await kept(instance, set, key)).toBe(expected[level]);
    });
  });

  it('lets an unwritten multiple prop leave the config in charge', async () => {
    expect(await kept({}, { app: true }, 'multiple')).toBe('a,b,c');
  });
});
