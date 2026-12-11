import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const lines = (...path: string[]): number =>
  readFileSync(join(import.meta.dirname, '..', ...path), 'utf8').split('\n').length;

describe('the theme files stay split', () => {
  it('keeps theme-config.ts as the join of the per-component config files', () => {
    // Each component adds three lines (import, type row, value row); the limit catches options written inline.
    expect(lines('src', 'theme-config.ts')).toBeLessThan(160);
  });

  it('keeps the control lists of the form field in their own partial', () => {
    expect(lines('src', 'styles', 'components', '_form-field.scss')).toBeLessThan(440);
    const controls = readFileSync(
      join(import.meta.dirname, '..', 'src', 'styles', 'components', '_form-field-controls.scss'),
      'utf8',
    );
    for (const control of [
      '.cck-input',
      '.cck-textarea',
      '.cck-chip-list',
      '.cck-number-field',
      '.cck-autocomplete__input',
      '.cck-button',
      '.cck-icon-button',
      '.cck-select',
      '.cck-time-picker',
    ]) {
      expect(controls.split('\n')).toContain(`  '${control}',`);
    }
  });
});
