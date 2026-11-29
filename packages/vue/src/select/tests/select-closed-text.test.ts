// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { selectAnatomy } from '@cocokits/machines/select';
import { SelectSearch } from '../index';
import { gone, item, mountView, selectRoot, settle, stubOverlayBrowser, trigger, valueText } from './fixtures';

const { classes } = selectAnatomy;

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const dishes = (): ReturnType<typeof item>[] => [item('cake', 'Cake'), item('burger', 'Burger')];

describe('Select text of a closed list', () => {
  it('shows the text of the selected option after mount, with no option on the page', async () => {
    mountView(() => selectRoot({ modelValue: 'cake' }, { items: dishes }));
    await settle();
    expect(valueText()).toBe('Cake');
    expect(document.querySelectorAll('[role="option"], [role="listbox"]')).toHaveLength(0);
    expect(document.querySelector(`.${classes.option}`)).toBeNull();
  });

  it('takes the text of a textValue, else of the item text, and the first label with multiple', async () => {
    mountView(() =>
      selectRoot(
        { multiple: true, modelValue: ['cake', 'burger'] },
        { items: () => [item('cake', 'Cake', { textValue: 'Chocolate cake' }), item('burger', 'Burger')] },
      ),
    );
    await settle();
    expect(valueText()).toBe('Chocolate cake');
    expect(document.querySelector(`.${classes.count}`)?.textContent).toBe('+1');
  });

  it('lets the children of the value, `items` and itemToStringLabel win over the option text', async () => {
    mountView(() => [
      selectRoot({ modelValue: 'cake' }, { items: dishes, valueSlot: () => 'Slot text' }),
      selectRoot({ modelValue: 'cake', items: { cake: 'From items' } }, { items: dishes, trigger: { id: 'b' } }),
      selectRoot(
        { modelValue: 'cake', itemToStringLabel: (value: string) => `Label ${value}` },
        { items: dishes, trigger: { id: 'c' } },
      ),
    ]);
    await settle();
    const texts = [...document.querySelectorAll(`.${classes.value}`)].map((element) => element.textContent.trim());
    expect(texts).toEqual(['Slot text', 'From items', 'Label cake']);
  });

  it('keeps the text across an open and a close, and never falls back to the value while it swaps', async () => {
    const user = userEvent.setup();
    mountView(() => selectRoot({ modelValue: 'cake' }, { items: dishes }));
    await settle();
    const seen: string[] = [];
    const watcher = new MutationObserver(() => seen.push(valueText() ?? ''));
    watcher.observe(trigger(), { childList: true, characterData: true, subtree: true });
    await user.click(trigger());
    await settle();
    expect(valueText()).toBe('Cake');
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(2);
    await user.keyboard('{Escape}');
    await gone();
    await settle();
    watcher.disconnect();
    expect(valueText()).toBe('Cake');
    expect(document.querySelectorAll('[role="option"], [role="listbox"]')).toHaveLength(0);
    expect(seen).not.toContain('cake');
  });

  it('shows the text of an option chosen while open, once the list is closed', async () => {
    const user = userEvent.setup();
    mountView(() => selectRoot({ defaultValue: 'cake' }, { items: dishes }));
    await settle();
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: 'Burger' }));
    await gone();
    await settle();
    expect(valueText()).toBe('Burger');
  });

  it('keeps no closed list for a force-mounted content: its options are in the document already', async () => {
    mountView(() => selectRoot({ modelValue: 'cake' }, { items: dishes, content: { forceMount: true } }));
    await settle();
    expect(valueText()).toBe('Cake');
    expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(0);
  });

  it('does not take a closed search for the search to focus', async () => {
    const user = userEvent.setup();
    mountView(() => selectRoot({ modelValue: 'cake', filter: true }, { items: () => [h(SelectSearch), ...dishes()] }));
    await settle();
    await user.click(trigger());
    await settle();
    const searches = document.querySelectorAll(`input.${classes.search}`);
    expect(searches).toHaveLength(1);
    expect(document.activeElement).toBe(searches[0]);
  });
});
