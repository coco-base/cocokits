import { describe, expect, it } from 'vitest';
import { declarationsInList, declarationsOf, read } from './css-test-helpers';

const chipCss = read('dist', 'components', 'chip.css');
const block = chipCss.slice(chipCss.indexOf('@media (forced-colors: active)'));
const selected = '.cck-chip:where(:has(> .cck-chip__content-wrapper[data-selected]))';
const filled = `${selected}:not([data-disabled])`;
const remove = `${filled} > .cck-chip__remove:not(:disabled)`;

describe('selected chip in forced colors', () => {
  it('fills the selected chip that is not disabled and keeps the browser backplate off the label', () => {
    const rule = declarationsOf(block, filled) ?? '';
    for (const line of ['background-color: Highlight', 'color: HighlightText', 'forced-color-adjust: none'])
      expect(rule).toContain(line);
    expect(declarationsOf(block, selected)).toBeUndefined();
  });

  it('gives the remove button back its system colors, which it would inherit from the pill', () => {
    expect(declarationsOf(block, '.cck-chip__remove')).toContain('forced-color-adjust: auto');
  });

  it('draws the enabled remove button of a selected chip and its focus ring in HighlightText', () => {
    expect(declarationsOf(block, remove)).toContain('color: HighlightText');
    expect(declarationsInList(block, `${remove}:focus-visible`)).toContain('outline-color: HighlightText');
  });
});
