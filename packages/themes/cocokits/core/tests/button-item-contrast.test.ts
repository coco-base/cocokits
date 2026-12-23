import { describe, expect, it } from 'vitest';
import { activeColor, BRANDS, buttonMix, contrast, FAMILIES, mix, MODES, readTokens, resolve } from './contrast-tokens';

// A Button or IconButton used as a tab draws its current bar and its focus ring in its own label color, so that color
// has to stand out from the fill (WCAG 1.4.11, 3:1) in every variant.
const HOVER_MIX = buttonMix('hover-mix');

/** The fill of each variant (an Active Color or Theme / Color token) and its label color; `basic` has no fill. */
const VARIANTS = [
  ['primary', 'color', 'on-color'],
  ['soft', 'container', 'on-container'],
  ['outline', 'surface/1', 'on-container'],
  ['basic on the page', 'surface/1', 'on-container'],
  ['basic on a fill list', 'surface/2', 'on-container'],
] as const;

describe.each(BRANDS)('%s brand button item', (brand) => {
  const color = (name: string, family: string, mode: string): string => {
    if (name.startsWith('surface/')) return resolve(`Theme / Color#${name}`, mode, brand);
    const value = String(activeColor?.tokens.find((t) => t.name === name)?.valuesByMode[family]);
    return resolve(/^\{(.+)\}$/.exec(value)?.[1] ?? '', mode, brand);
  };

  it.each(MODES.flatMap((mode) => FAMILIES.map((family) => [family, mode] as const)))(
    'keeps the mark 3:1 on the fill at rest and hovered: %s in %s mode',
    (family, mode) => {
      for (const [variant, fillName, inkName] of VARIANTS) {
        const fill = color(fillName, family, mode);
        const ink = color(inkName, family, mode);
        for (const [state, shown] of [
          ['rest', fill],
          ['hover', mix(fill, ink, HOVER_MIX)],
        ] as const) {
          const measured = contrast(ink, shown);
          expect
            .soft(measured, `${brand} ${variant} ${state} ${family} ${mode}: ${measured.toFixed(2)}:1`)
            .toBeGreaterThanOrEqual(3);
        }
      }
    },
  );
});

describe.each([
  ['button', 'Button', 'label-color'],
  ['icon-button', 'Icon Button', 'icon-color'],
])('the %s tokens the pairs measure', (file, name, ink) => {
  const structure = readTokens(`${file}.tokens.json`).collections.find((c) => c.name === `${name} / Structure`);
  const value = (token: string): string | number | undefined =>
    structure?.tokens.find((t) => t.name === token)?.valuesByMode.Default;

  it('are the fills and inks of VARIANTS', () => {
    expect(value('solid-bg')).toBe('{Theme / Active Color#color}');
    expect(value(`solid-${ink}`)).toBe('{Theme / Active Color#on-color}');
    expect(value('soft-bg')).toBe('{Theme / Active Color#container}');
    expect(value(ink)).toBe('{Theme / Active Color#on-container}');
    expect(value('outline-bg')).toBe('{Theme / Color#surface/1}');
    expect(value('hover-mix')).toBe('{Theme / Opacity#opacity-10}');
  });
});
