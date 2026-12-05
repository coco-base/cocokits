import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcRoot = join(import.meta.dirname, '..', '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'tests' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function importers(peer: string): string[] {
  return sourceFiles(srcRoot)
    .filter((file) => new RegExp(`from '${peer}'`).test(readFileSync(file, 'utf8')))
    .map((file) => relative(srcRoot, file).split(sep)[0] ?? '');
}

describe('optional peers', () => {
  it.each([
    { peer: '@internationalized/number', module: 'i18n' },
    { peer: '@internationalized/date', module: 'date' },
  ])('only cdk/$module imports $peer', ({ peer, module }) => {
    expect(new Set(importers(peer))).toEqual(new Set([module]));
  });
});
