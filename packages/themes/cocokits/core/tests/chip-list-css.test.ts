import { describe, expect, it } from 'vitest';
import { declarationsOf, read } from './css-test-helpers';

const listCss = read('dist', 'components', 'chip-list.css');
/** The chips of a disabled list, of a read-only list and of a list whose text box is disabled. */
const RESET =
  '.cck-chip-list:where([data-disabled], [data-readonly], :has(> .cck-chip-list__input:disabled)) > .cck-chip[data-disabled]';
const forced = listCss.slice(listCss.indexOf('@media (forced-colors: active)'));

describe('disabled chip of a chip list', () => {
  it('gives up its own fade and cursor only when the list is disabled or read-only', () => {
    const reset = declarationsOf(listCss, RESET);
    expect(reset).toContain('opacity: 1;');
    expect(reset).toContain('cursor: inherit;');
    // No rule reaches the disabled chips of every list.
    expect(declarationsOf(listCss, '.cck-chip-list > .cck-chip[data-disabled]')).toBeUndefined();
  });

  it('keeps the disabled look of the Chip in an enabled, editable list', () => {
    const own = declarationsOf(listCss, '.cck-chip[data-disabled]');
    expect(own).toContain('opacity: var(--cck-chip-disabled-opacity);');
    expect(own).toContain('cursor: not-allowed;');
    // Forced colors: the system color tells the state.
    expect(declarationsOf(forced, '.cck-chip[data-disabled]')).toContain('color: GrayText;');
  });
});
