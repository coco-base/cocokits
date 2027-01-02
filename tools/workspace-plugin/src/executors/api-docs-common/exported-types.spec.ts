import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { exportedTypesOf } from './exported-types';
import type { ApiTypeJson } from './types';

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
  '/other.ts': [
    '/** What another component holds. */',
    'export type Value = string;',
    '/** A type of another component. */',
    'export type Hidden = string;',
    '/** A type that only a quoted text names. */',
    'export type Quoted = string;',
    "type Reason = 'user' | 'reset';",
    '',
  ].join('\n'),
  '/change.ts': [
    '/** Why a value changed. */',
    'export interface Change<Reason extends string = string> {',
    '  /** The reason. */',
    '  readonly reason: Reason;',
    '}',
    '/** A change with its value. */',
    'export interface ValueChange<Reason extends string = string> extends Change<Reason> {',
    '  /** The value. */',
    '  readonly value: string;',
    '}',
    '',
  ].join('\n'),
};

function typeRows(name: string): ApiTypeJson[] {
  const options: ts.CompilerOptions = { noEmit: true, types: [], strict: true };
  const host = ts.createCompilerHost(options);
  const read = host.readFile.bind(host);
  host.readFile = (path) => FILES[path] ?? read(path);
  host.fileExists = (path) => path in FILES;
  host.getSourceFile = (path, version) => {
    const text = FILES[path];
    return text === undefined ? undefined : ts.createSourceFile(path, text, version, true);
  };
  const program = ts.createProgram({ rootNames: Object.keys(FILES), options, host });
  const file = program.getSourceFile(name);
  if (file === undefined) throw new Error('no source');
  return exportedTypesOf(program, program.getTypeChecker(), file, 'slider', () => false, []);
}

describe('exportedTypesOf', () => {
  it('lists a type that a member names, and none that only a comment or a quoted text names', () => {
    expect(typeRows('/labels.ts').map((row) => row.name)).toEqual(['Labels', 'Shown']);
  });

  it('keeps a type parameter that an inherited field names, also when another file has an alias of that name', () => {
    const row = typeRows('/change.ts').find((item) => item.name === 'ValueChange');
    const reason = row?.fields.find((field) => field.name === 'reason');
    expect(reason?.type).toBe('Reason');
    expect(reason?.values).toBeUndefined();
  });
});
