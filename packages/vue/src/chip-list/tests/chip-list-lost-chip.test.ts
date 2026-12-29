// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blurToPage, engines, nextTask, settle } from '../../internal/tests/lose-focus';
import { mountView } from '../../internal/tests/mount-helpers';
import { stubOverlayBrowser } from '../../internal/tests/stub-overlay-browser';
import { list, listRoot } from './fixtures';
import { going, left, mountVisit, removeOf, textBox, type ChipFacts } from './focus-visit-host';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const content = (text: string): HTMLElement => screen.getByRole('button', { name: text });
const plain: readonly ChipFacts[] = [{ text: 'a' }, { text: 'b' }];
const selectable: readonly ChipFacts[] = [
  { text: 'a', selected: false },
  { text: 'b', selected: false },
];

const toItem = ({ text, selected }: ChipFacts): { value: string; selected?: boolean } => ({ value: text, selected });

describe('only the focused chip of a Chip list is disabled', () => {
  it('its content button had the focus: the browser drops the focus, which is one real leave', async () => {
    const host = await mountVisit(selectable);
    content('a').focus();
    await settle();
    expect(host.state()).toEqual(going);
    host.setChips([{ ...selectable[0], disabled: true }, selectable[1]]);
    await nextTask();
    expect(host.state()).toEqual({ blurs: 0, touched: false, shown: false });
    blurToPage();
    await settle();
    expect(document.activeElement).toBe(document.body);
    expect(host.state()).toEqual(left);
    content('b').focus();
    await settle();
    expect(host.state()).toEqual({ ...left, shown: true });
  });

  it.each(engines)('its remove button had the focus, $engine: the text box takes the focus', async ({ prepare }) => {
    const host = await mountVisit(plain);
    removeOf('a').focus();
    prepare();
    host.setChips([{ ...plain[0], disabled: true }, plain[1]]);
    await settle();
    expect(document.activeElement).toBe(textBox());
    expect(host.state()).toEqual(going);
  });

  it.each(engines)(
    'its remove button had the focus, the text box is disabled, $engine: one real leave',
    async (row) => {
      const host = await mountVisit(plain, { isBoxDisabled: true });
      expect(textBox().disabled).toBe(true);
      removeOf('a').focus();
      row.prepare();
      host.setChips([{ ...plain[0], disabled: true }, plain[1]]);
      await settle();
      expect(document.activeElement).toBe(document.body);
      expect(host.state()).toEqual(left);
      removeOf('b').focus();
      await settle();
      expect(host.state()).toEqual({ ...left, shown: true });
    },
  );
});

describe('the app removes the focused chip of an enabled Chip list', () => {
  const buttons = [
    { button: 'remove button', start: plain, find: removeOf },
    { button: 'content button', start: selectable, find: content },
  ];
  const table = engines.flatMap((engine) => buttons.map((button) => ({ ...engine, ...button })));

  it.each(table)('$button, $engine: the text box takes the focus', async ({ prepare, start, find }) => {
    const host = await mountVisit(start);
    find('a').focus();
    prepare();
    host.setChips([start[1]]);
    await settle();
    expect(document.activeElement).toBe(textBox());
    expect(host.state()).toEqual(going);
  });

  it.each(table)('$button, $engine: one real leave with a disabled text box', async ({ prepare, start, find }) => {
    const host = await mountVisit(start, { isBoxDisabled: true });
    find('a').focus();
    prepare();
    host.setChips([start[1]]);
    await settle();
    expect(document.activeElement).toBe(document.body);
    expect(host.state()).toEqual(left);
  });

  it('another chip goes: the focus stays', async () => {
    const host = await mountVisit(plain);
    removeOf('b').focus();
    host.setChips([plain[1]]);
    await settle();
    expect(document.activeElement).toBe(removeOf('b'));
    expect(host.state()).toEqual(going);
  });

  it('the whole list goes: its text box takes no focus on the way', async () => {
    await mountVisit(plain);
    const onFocus = vi.fn();
    textBox().addEventListener('focus', onFocus);
    removeOf('a').focus();
    cleanup();
    expect(onFocus).not.toHaveBeenCalled();
  });
});

it('a list turns read-only with the focus on a content button: the visit goes on in the text box', async () => {
  const isReadonly = ref(false);
  const onBlur = vi.fn();
  mountView(() => list({ defaultValue: selectable.map(toItem), readonly: isReadonly.value, onBlur }));
  await settle();
  content('a').focus();
  isReadonly.value = true;
  await settle();
  expect(document.activeElement).toBe(textBox());
  expect(onBlur).not.toHaveBeenCalled();
  expect(listRoot().hasAttribute('data-focused')).toBe(true);
});
