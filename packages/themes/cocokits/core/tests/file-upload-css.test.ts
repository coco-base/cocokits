import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '../src/index';
import { declarationsOfAll, read, ref, selectorsOf, structureTokenOf } from './css-test-helpers';

const css = read('dist', 'components', 'file-upload.css');
const styles = read('dist', 'styles.css');
const rule = (selector: string): string => declarationsOfAll(css, selector);

describe('file upload theme', () => {
  const root = '.cck-file-upload';
  const zone = '.cck-file-upload__dropzone';

  it('has one structure token set, each an alias', () => {
    const aliases: Record<string, string> = {
      'file-upload-gap': 'spacing-4',
      'file-upload-dropzone-padding-block': 'spacing-8',
      'file-upload-dropzone-padding-inline': 'spacing-9',
      'file-upload-dropzone-gap': 'spacing-3',
      'file-upload-dropzone-radius': 'radius-lg',
      'file-upload-dropzone-border-width': 'border-width-1',
      'file-upload-dropzone-border-color': 'border/3',
      'file-upload-dropzone-bg': 'surface/1',
      'file-upload-dropzone-text-color': 'text/2',
      'file-upload-dropzone-invalid-border-color': 'danger/color',
      'file-upload-dropzone-dragging-border-color': 'brand/color',
      'file-upload-dropzone-dragging-mix': 'opacity-5',
      'file-upload-dropzone-reject-border-color': 'danger/color',
      'file-upload-dropzone-readonly-bg': 'surface/2',
      'file-upload-disabled-opacity': 'opacity-50',
    };
    for (const [token, alias] of Object.entries(aliases)) {
      expect(structureTokenOf(root, token), token).toBe(ref(alias.replace('/', '-')));
    }
  });

  it('reads every token it owns, and owns every token it reads', () => {
    const json = JSON.parse(read('src', 'tokens', 'file-upload.tokens.json')) as {
      collections: { tokens: { name: string }[] }[];
    };
    const owned = json.collections.flatMap((c) => c.tokens.map((t) => `--cck-file-upload-${t.name}`));
    const read_ = new Set(css.match(/--cck-file-upload-[a-z-]+/g));
    expect([...read_].sort()).toEqual([...owned].sort());
  });

  it('lays the root out as a column and restates [hidden]', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(rule(root)).toContain('flex-direction: column');
    expect(rule(root)).toContain('gap: var(--cck-file-upload-gap)');
    expect(rule(`${root}[hidden]`)).toContain('display: none');
    expect(rule(`${zone}[hidden]`)).toContain('display: none');
  });

  it('draws a dashed dropzone at rest', () => {
    const block = rule(zone);
    expect(block).toContain(' dashed var(--cck-file-upload-dropzone-border-color)');
    expect(block).toContain('align-self: stretch');
    expect(block).toContain('text-align: center');
    expect(block).toContain('var(--cck-file-upload-dropzone-border-color)');
  });

  it('shows drag, refusal, read-only and disabled in that order', () => {
    expect(rule(`${zone}[data-dragging]`)).toContain('var(--cck-file-upload-dropzone-dragging-border-color)');
    expect(rule(`${zone}[data-drag-reject]`)).toContain('var(--cck-file-upload-dropzone-reject-border-color)');
    expect(css.indexOf('[data-drag-reject]')).toBeGreaterThan(css.indexOf('[data-dragging]'));
    expect(rule(`${zone}[data-readonly]`)).toContain('var(--cck-file-upload-dropzone-readonly-bg)');
    const disabled = rule(`${zone}[data-disabled]`);
    expect(disabled).toContain('opacity: var(--cck-file-upload-disabled-opacity)');
    expect(disabled).toContain('cursor: not-allowed');
  });

  const invalid = `${root}:where([data-invalid]):where([data-touched], [data-submitted]) ${zone}`;
  const trigger = '.cck-file-upload__trigger';
  const enabledTrigger = `${trigger}:not([data-disabled], :disabled)`;
  const invalidTrigger = `${root}[data-invalid]:is([data-touched], [data-submitted]):not(:has(${zone})) ${enabledTrigger}`;
  const readOnlyTrigger = `${root} ${trigger}[data-readonly]:not([data-disabled], :disabled)`;

  it('shows the danger border of an invalid root once touched or submitted, below the drag borders', () => {
    expect(rule(invalid)).toContain('border-color: var(--cck-file-upload-dropzone-invalid-border-color)');
    expect(css.indexOf(invalid)).toBeLessThan(css.indexOf('[data-dragging]'));
    // No rule reads `data-invalid` without the touched or submitted gate.
    expect(css.match(/\[data-invalid\]/g)).toHaveLength(
      css.split(invalid).length + css.split(invalidTrigger).length - 2,
    );
  });

  it('keeps the resting border on a disabled dropzone of an invalid root', () => {
    expect(rule(`${zone}[data-disabled]`)).toContain('border-color: var(--cck-file-upload-dropzone-border-color)');
  });

  it('draws no outline outside forced colors', () => {
    expect(css.slice(0, css.indexOf('@media (forced-colors: active)'))).not.toContain('outline');
  });

  describe('forced colors', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    const forcedRule = (selector: string): string => declarationsOfAll(forced, selector);
    const inset = 'outline-offset: calc(-4 * var(--cck-file-upload-dropzone-border-width))';

    it('draws the resting border in the text color', () => {
      expect(forcedRule(zone)).toContain('border-color: CanvasText');
    });

    it('draws a drag as a solid highlight border', () => {
      expect(forcedRule(`${zone}[data-dragging]`)).toContain('border-style: solid');
      expect(forcedRule(`${zone}[data-dragging]`)).toContain('border-color: Highlight');
    });

    it('draws a refused drag as a dotted border', () => {
      expect(forcedRule(`${zone}[data-drag-reject]`)).toContain('border-style: dotted');
    });

    it('marks read-only with a thin inner outline', () => {
      const block = forcedRule(`${zone}[data-readonly]`);
      expect(block).toContain('outline: var(--cck-file-upload-dropzone-border-width) solid CanvasText');
      expect(block).toContain(inset);
    });

    it('marks invalid, once touched or submitted, with a thick inner outline', () => {
      const block = forcedRule(invalid);
      expect(block).toContain('outline: calc(2 * var(--cck-file-upload-dropzone-border-width)) solid CanvasText');
      expect(block).toContain(inset);
    });

    it('draws disabled in the gray text color, not faded and with no outline', () => {
      const block = forcedRule(`${zone}[data-disabled]`);
      expect(block).toContain('border-color: GrayText');
      expect(block).toContain('color: GrayText');
      expect(block).toContain('opacity: 1');
      expect(block).toContain('outline: none');
    });
  });

  it('shows the danger border on the enabled trigger of an invalid root without a dropzone', () => {
    expect(rule(invalidTrigger)).toContain('border-color: var(--cck-file-upload-dropzone-invalid-border-color)');
  });

  it('shows a read-only trigger on the read-only fill, also under the pointer, and dashed in forced colors', () => {
    const block = rule(readOnlyTrigger);
    for (const line of [
      'border-color: var(--cck-file-upload-dropzone-border-color)',
      'background-color: var(--cck-file-upload-dropzone-readonly-bg)',
      'color: var(--cck-file-upload-dropzone-text-color)',
      'box-shadow: none',
      'cursor: default',
    ])
      expect(block).toContain(line);
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(declarationsOfAll(forced, readOnlyTrigger)).toContain('border-style: dashed');
  });

  it('has no rule for the input, and none for a trigger at rest', () => {
    expect(css).not.toContain('__input');
    const triggers = selectorsOf(css).filter((selector) => selector.includes('__trigger'));
    expect(new Set(triggers)).toEqual(new Set([invalidTrigger, readOnlyTrigger]));
  });

  it('is in the whole theme and supported with no options', () => {
    expect(styles).toContain('.cck-file-upload {');
    expect(cocokitsThemeConfig.components['file-upload']).toEqual({});
  });
});
