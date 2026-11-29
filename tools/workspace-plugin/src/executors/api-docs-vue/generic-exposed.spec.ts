import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO } from '../api-docs-common/testing/scratch';
import { readExposedOfGenericComponents } from './generic-exposed';

interface Helpers {
  inferComponentExposed?: unknown;
}

const requireFromRepo = createRequire(join(REPO, 'package.json'));
const helpers = requireFromRepo(
  join(dirname(requireFromRepo.resolve('vue-component-meta')), 'lib', 'helpers'),
) as Helpers;

describe('readExposedOfGenericComponents', () => {
  it('puts the original helper back when the function it returned is called', () => {
    const original = helpers.inferComponentExposed;
    const restore = readExposedOfGenericComponents(REPO);
    expect(helpers.inferComponentExposed).not.toBe(original);
    restore();
    expect(helpers.inferComponentExposed).toBe(original);
  });

  it('throws an error that names vue-component-meta when the helper is missing', () => {
    const original = helpers.inferComponentExposed;
    helpers.inferComponentExposed = undefined;
    try {
      expect(() => readExposedOfGenericComponents(REPO)).toThrow(
        /vue-component-meta@\d+\.\d+\.\d+ has no inferComponentExposed/,
      );
      expect(helpers.inferComponentExposed).toBeUndefined();
    } finally {
      helpers.inferComponentExposed = original;
    }
  });
});
