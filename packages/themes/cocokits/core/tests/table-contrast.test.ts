import { describe, expect, it } from 'vitest';
import { BRANDS, contrast, MODES, mix, readTokens, resolve } from './contrast-tokens';

/** Pairs below 3:1 (WCAG 1.4.11): the Yellow focus color, the known exception of the other components. */
const FOCUS_FLOOR = 1.7;
/** The share of the half step the Table mixes into its fills, and of ink a hovered row adds. */
const BAND = 50;
const HOVER = 10;

describe.each(BRANDS)('%s brand table', (brand) => {
  const color = (name: string, mode: string): string => resolve(`Theme / Color#${name}`, mode, brand);
  const ratio = (foreground: string, background: string, mode: string): number =>
    contrast(color(foreground, mode), color(background, mode));
  const pair = (key: string, measured: number, level: number): void => {
    expect
      .soft(measured, `${brand}: ${key}: ${measured.toFixed(2)}:1, needs ${String(level)}:1`)
      .toBeGreaterThanOrEqual(level);
  };
  const band = (alias: string, mode: string): string => mix(color('surface/1', mode), color(alias, mode), BAND);

  it.each(MODES)('the body ink on the header, footer, detail and hover fills in %s mode', (mode) => {
    pair(`table band text: text/1 ${mode}`, contrast(color('text/1', mode), band('surface/2', mode)), 4.5);
  });

  it.each(MODES)('the body ink on the selected row, alone and under the pointer, in %s mode', (mode) => {
    const selected = color('brand/container', mode);
    pair(`table selected: text/1 ${mode}`, contrast(color('text/1', mode), selected), 4.5);
    pair(
      `table selected hover: text/1 ${mode}`,
      contrast(color('text/1', mode), mix(selected, color('text/1', mode), HOVER)),
      4.5,
    );
  });

  it.each(MODES.flatMap((mode) => ['success', 'warning', 'danger'].map((family) => [family, mode] as const)))(
    'the ink of a %s status row on its band, alone and under the pointer, in %s mode',
    (family, mode) => {
      const fill = band(`${family}/container`, mode);
      const ink = color(`${family}/on-container`, mode);
      pair(`table status row: ${family} ${mode}`, contrast(ink, fill), 4.5);
      pair(`table status row hover: ${family} ${mode}`, contrast(ink, mix(fill, ink, HOVER)), 4.5);
    },
  );

  // The dark level is the one of the docs site's table contract. The light palette draws every border below it: 1.2 is
  // the floor of a border on a surface (contrast.test.ts).
  it.each([
    ['Light', 1.2],
    ['Dark', 1.5],
  ] as const)('the divider of a header cell, not sorted and sorted, on its fill in %s mode', (mode, level) => {
    pair(
      `table header divider: border/2 on band ${mode}`,
      contrast(color('border/2', mode), band('surface/2', mode)),
      level,
    );
    pair(
      `table sorted header divider: neutral/edge on surface/2 ${mode}`,
      ratio('neutral/edge', 'surface/2', mode),
      level,
    );
  });

  it.each(MODES)('the caption, the empty text, the expand icon, the indicator and the focus in %s mode', (mode) => {
    pair(`table caption: text/2 ${mode}`, ratio('text/2', 'surface/1', mode), 4.5);
    pair(`table empty text: text/3 ${mode}`, ratio('text/3', 'surface/1', mode), 4.5);
    pair(
      `table expand icon: text/3 on selected ${mode}`,
      contrast(color('text/3', mode), color('brand/container', mode)),
      3,
    );
    pair(`table indicator: text/1 on band ${mode}`, contrast(color('text/1', mode), band('surface/2', mode)), 3);
    pair(
      `table focus: focus/2 on band ${mode}`,
      contrast(color('focus/2', mode), band('surface/2', mode)),
      FOCUS_FLOOR,
    );
    pair(
      `table focus: focus/2 on selected ${mode}`,
      contrast(color('focus/2', mode), color('brand/container', mode)),
      FOCUS_FLOOR,
    );
  });
});

describe('the pointers the table pairs measure', () => {
  it('points the Table fills at the tokens the Table block above measures', () => {
    const structure = readTokens('table.tokens.json').collections.find((c) => c.name === 'Table / Structure');
    const value = (name: string): string | number | undefined =>
      structure?.tokens.find((t) => t.name === name)?.valuesByMode.Default;
    expect(value('header-color')).toBe('{Theme / Color#text/1}');
    expect(value('header-bg')).toBe('{Theme / Color#surface/2}');
    expect(value('border-color')).toBe('{Theme / Color#border/2}');
    expect(value('sorted-header-bg')).toBe('{Theme / Color#surface/2}');
    expect(value('sorted-header-border-color')).toBe('{Theme / Color#neutral/edge}');
    expect(value('selected-bg')).toBe('{Theme / Color#brand/container}');
    expect(value('selected-color')).toBe('{Theme / Color#text/1}');
    expect(value('indicator-color')).toBe('{Theme / Color#text/1}');
    expect(value('success-bg')).toBe('{Theme / Color#success/container}');
    expect(value('success-color')).toBe('{Theme / Color#success/on-container}');
    expect(value('band-mix')).toBe('{Theme / Opacity#opacity-50}');
    expect(value('trigger-hover-mix')).toBe('{Theme / Opacity#opacity-10}');
  });
});
