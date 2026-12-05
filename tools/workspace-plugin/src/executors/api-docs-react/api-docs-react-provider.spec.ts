import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { REPO, scratchArea } from '../api-docs-common/testing/scratch';
import type { ApiDocJson } from '../api-docs-common/types';
import { extractReactApiDocs } from './extract';

const FIXTURES = join(import.meta.dirname, 'fixtures');
const fixture = (name: string): string => readFileSync(join(FIXTURES, `${name}.txt`), 'utf8');
const area = scratchArea('api-docs-react-provider');

const TSCONFIG = {
  compilerOptions: {
    jsx: 'react-jsx',
    strict: true,
    types: [],
    noEmit: true,
    paths: {},
    exactOptionalPropertyTypes: true,
  },
  include: ['**/*.ts', '**/*.tsx'],
};

function extract(name: string, thing: string): ApiDocJson[] {
  const { project, tsConfig } = area.create(
    name,
    { 'src/thing/thing.ts': thing, 'src/thing/index.ts': fixture('index.ts') },
    TSCONFIG,
  );
  return extractReactApiDocs(REPO, project, tsConfig);
}

afterEach(() => {
  area.clean();
});

describe('extractReactApiDocs, @cckProvider', () => {
  it('documents a component tagged @cckProvider as a framework-only export, with no @cckPart', () => {
    const part = extract('provider', fixture('thing.ts').replace('@cckPart root', '@cckProvider'))[0]?.parts[0];
    expect(part).toMatchObject({
      name: 'Thing',
      anatomyPart: 'configProvider',
      semanticId: 'thing.configProvider',
      frameworkOnly: true,
    });
  });

  it('still demands @cckPart or @cckProvider from a component with neither', () => {
    const thing = fixture('thing.ts').replace(' * @cckPart root\n', '');
    expect(() => extract('neither', thing)).toThrow('or "@cckProvider"');
  });
});
