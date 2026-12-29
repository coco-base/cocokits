// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { engines, settle } from '../../internal/tests/lose-focus';
import { stubOverlayBrowser } from '../../internal/tests/stub-overlay-browser';
import { going, left, mountVisit, removeOf, textBox } from './focus-visit-host';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const start = [{ text: 'a' }, { text: 'b' }, { text: 'c' }];

/** What removes the focused chip, and the chip that has the focus after it. `null` is the text box. */
const removals = engines.flatMap((engine) => [
  { ...engine, how: 'Backspace', keys: '{Backspace}', chip: 'b', next: 'a' },
  { ...engine, how: 'Backspace on the last chip', keys: '{Backspace}', chip: 'c', next: 'b' },
  { ...engine, how: 'Backspace on the first chip', keys: '{Backspace}', chip: 'a', next: null },
  { ...engine, how: 'Delete', keys: '{Delete}', chip: 'b', next: 'c' },
  { ...engine, how: 'Delete on the last chip', keys: '{Delete}', chip: 'c', next: null },
  { ...engine, how: 'its remove button', keys: '{Enter}', chip: 'b', next: null },
]);

describe('the user removes the focused chip of an enabled Chip list', () => {
  it.each(removals)('$how, $engine: the focus moves on, which is no leave', async ({ prepare, keys, chip, next }) => {
    const host = await mountVisit(start);
    const user = userEvent.setup();
    removeOf(chip).focus();
    prepare();
    await user.keyboard(keys);
    await settle();
    expect(document.activeElement).toBe(next === null ? textBox() : removeOf(next));
    expect(host.state()).toEqual(going);
  });

  it.each(engines)('Backspace, $engine: the focus does not visit the text box on its way', async ({ prepare }) => {
    await mountVisit(start);
    const onFocus = vi.fn();
    textBox().addEventListener('focus', onFocus);
    removeOf('c').focus();
    prepare();
    await userEvent.keyboard('{Backspace}');
    await settle();
    expect(document.activeElement).toBe(removeOf('b'));
    expect(onFocus).not.toHaveBeenCalled();
  });

  const ways = engines.flatMap((engine) => ['{Backspace}', '{Delete}', '{Enter}'].map((keys) => ({ ...engine, keys })));

  it.each(ways)('$keys on the only chip, $engine: one real leave when nothing takes the focus', async (way) => {
    const host = await mountVisit([start[0]], { isBoxDisabled: true });
    removeOf('a').focus();
    way.prepare();
    await userEvent.keyboard(way.keys);
    await settle();
    expect(document.activeElement).toBe(document.body);
    expect(host.state()).toEqual(left);
  });
});
