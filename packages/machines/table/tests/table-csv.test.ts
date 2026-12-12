import { describe, expect, it } from 'vitest';
import { toTableCsv } from '../index';

interface Row {
  readonly name: unknown;
  readonly total?: unknown;
}
const columns = [
  { header: 'Name', column: 'name' },
  { header: 'Total', getValue: (row: Row) => row.total },
];

describe('toTableCsv', () => {
  it('writes the header line and one line per row, each ended by CRLF', () => {
    expect(
      toTableCsv(
        [
          { name: 'a', total: 1 },
          { name: 'b', total: 2 },
        ],
        columns,
      ),
    ).toBe('Name,Total\r\na,1\r\nb,2\r\n');
  });

  it('leaves the header out with header false', () => {
    expect(toTableCsv([{ name: 'a', total: 1 }], columns, { header: false })).toBe('a,1\r\n');
  });

  it('uses the separator option', () => {
    expect(toTableCsv([{ name: 'a;b', total: 1 }], columns, { separator: ';' })).toBe('Name;Total\r\n"a;b";1\r\n');
  });

  it.each([
    { name: 'a,b', text: '"a,b"' },
    { name: 'say "hi"', text: '"say ""hi"""' },
    { name: 'one\rtwo', text: '"one\rtwo"' },
    { name: 'one\ntwo', text: '"one\ntwo"' },
  ])('quotes the field $text', ({ name, text }) => {
    expect(toTableCsv([{ name }], [{ header: 'N', column: 'name' }], { header: false })).toBe(`${text}\r\n`);
  });

  it('writes null and undefined empty and a Date as ISO text', () => {
    const rows = [{ name: null, total: undefined }, { name: new Date('2026-03-01T10:00:00Z') }];
    expect(toTableCsv(rows, columns, { header: false })).toBe(',\r\n2026-03-01T10:00:00.000Z,\r\n');
  });

  it.each([
    ['=1+1', "'=1+1"],
    ['+x', "'+x"],
    ['-x', "'-x"],
    ['@x', "'@x"],
    ['\tx', "'\tx"],
    ['plain', 'plain'],
  ])('prefixes the string %j as %j', (name, text) => {
    expect(toTableCsv([{ name }], [{ header: 'N', column: 'name' }], { header: false })).toBe(`${text}\r\n`);
  });

  it('does not prefix a negative number', () => {
    expect(toTableCsv([{ name: -5 }], [{ header: 'N', column: 'name' }], { header: false })).toBe('-5\r\n');
  });

  it('never changes the input', () => {
    const rows = Object.freeze([Object.freeze({ name: 'a' })]);
    expect(() => toTableCsv(rows, columns)).not.toThrow();
  });
});
