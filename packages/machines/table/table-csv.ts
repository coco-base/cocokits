import type { TableCsvColumn, TableCsvOptions } from './table.types';

const FORMULA_START = /^[=+\-@\t\r]/;

function toField(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  if (typeof value === 'string') return FORMULA_START.test(value) ? `'${value}` : value;
  return typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint' ? String(value) : '';
}

function quote(field: string, separator: string): string {
  return field.includes(separator) || /["\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}

/**
 * Turns rows into CSV text. Pure and SSR-safe: the download is the app's code.
 *
 * Lines end with CRLF. A field with the separator, a quote, CR or LF is quoted with doubled quotes. `null` and
 * `undefined` are empty and a `Date` is its ISO text. A string that starts with `=`, `+`, `-`, `@`, a tab or CR gets
 * a leading `'`, so a spreadsheet never runs it as a formula (OWASP CSV injection); numbers are never prefixed.
 *
 * @param rows - The rows.
 * @param columns - The columns, in order: the header text and where the value comes from.
 * @param options - Whether to write the header line, and the separator.
 * @returns The CSV text.
 */
export function toTableCsv<Row>(
  rows: readonly Row[],
  columns: readonly TableCsvColumn<Row>[],
  options: TableCsvOptions = {},
): string {
  const { header = true, separator = ',' } = options;
  const line = (fields: readonly string[]): string =>
    `${fields.map((field) => quote(field, separator)).join(separator)}\r\n`;
  const readValue = (row: Row, column: TableCsvColumn<Row>): unknown => {
    if (column.getValue) return column.getValue(row);
    return column.column === undefined ? undefined : (row as Readonly<Record<string, unknown>>)[column.column];
  };
  const head = header ? line(columns.map((column) => toField(column.header))) : '';
  return head + rows.map((row) => line(columns.map((column) => toField(readValue(row, column))))).join('');
}
