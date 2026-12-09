import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '../src/index';
import { declarationsOfAll, read, ref, structureTokenOf } from './css-test-helpers';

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
      'file-upload-dropzone-gap': 'spacing-2',
      'file-upload-dropzone-radius': 'radius-lg',
      'file-upload-dropzone-border-width': 'border-width-1',
      'file-upload-dropzone-border-color': 'border/3',
      'file-upload-dropzone-bg': 'surface/1',
      'file-upload-dropzone-text-color': 'text/2',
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

  it('keeps the state off colour alone in forced colors', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('CanvasText');
    expect(forced).toContain('Highlight');
    expect(forced).toContain('border-style: solid');
    expect(forced).toContain('border-style: dotted');
  });

  it('has no rule for the input or the trigger', () => {
    expect(css).not.toContain('__input');
    expect(css).not.toContain('__trigger');
  });

  it('is in the whole theme and supported with no options', () => {
    expect(styles).toContain('.cck-file-upload {');
    expect(cocokitsThemeConfig.components['file-upload']).toEqual({});
  });
});
