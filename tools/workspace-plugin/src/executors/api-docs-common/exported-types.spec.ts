import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { exportedTypesOf } from './exported-types';

const FILES: Record<string, string> = {
  '/labels.ts': [
    "import type { Shown } from './shown';",
    '/** The texts of the slider. */',
    'export type Labels = Readonly<{',
    "  /** The text of the Value part. A thumb's name is not in it. */",
    '  text: string;',
    '  /* The Hidden one. */',
    '  shown: Shown;',
    "  open: '/* Quoted' | '*/';",
    '}>;',
    '',
  ].join('\n'),
  '/shown.ts':
    '/** What the part shows. */\nexport interface Shown {\n  /** The words. */\n  readonly words: string;\n}\n',
  '/twice.ts': [
    "import type { Shown } from './shown';",
    '/** One part, or a list of them. */',
    'export type Parts = Shown | readonly Shown[];',
    '',
  ].join('\n'),
  '/other.ts': [
    '/** What another component holds. */',
    'export type Value = string;',
    '/** A type of another component. */',
    'export type Hidden = string;',
    '/** A type that only a quoted text names. */',
    'export type Quoted = string;',
    '',
  ].join('\n'),
};

function typeNames(entry = '/labels.ts'): string[] {
  const options: ts.CompilerOptions = { noEmit: true, types: [], strict: true };
  const host = ts.createCompilerHost(options);
  const read = host.readFile.bind(host);
  host.readFile = (name) => FILES[name] ?? read(name);
  host.fileExists = (name) => name in FILES;
  host.getSourceFile = (name, version) => {
    const text = FILES[name];
    return text === undefined ? undefined : ts.createSourceFile(name, text, version, true);
  };
  const program = ts.createProgram({ rootNames: Object.keys(FILES), options, host });
  const file = program.getSourceFile(entry);
  if (file === undefined) throw new Error('no source');
  return exportedTypesOf(program, program.getTypeChecker(), file, 'slider', () => false, []).map((row) => row.name);
}

describe('exportedTypesOf', () => {
  it('lists a type that a member names, and none that only a comment or a quoted text names', () => {
    expect(typeNames()).toEqual(['Labels', 'Shown']);
  });

  it('lists a type once that one text names twice', () => {
    expect(typeNames('/twice.ts')).toEqual(['Parts', 'Shown']);
  });
});
